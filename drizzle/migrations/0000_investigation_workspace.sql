create type public.app_role as enum ('senior_official', 'investigator');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  rank text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create sequence public.case_code_seq start 1;
create sequence public.footage_ref_seq start 1;

create table public.cases (
  id uuid primary key default gen_random_uuid(),
  code text not null default '',
  title text not null check (btrim(title) <> ''),
  status text not null default 'open' check (status in ('open', 'pending', 'solved')),
  location text not null default '',
  summary text not null default '',
  lead_id uuid not null default auth.uid(),
  lead_name text not null default '',
  opened_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index cases_lead_id_idx on public.cases (lead_id);

create table public.case_members (
  case_id uuid not null references public.cases(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_name text not null default '',
  added_at timestamptz not null default now(),
  primary key (case_id, user_id)
);
create index case_members_user_case_idx on public.case_members (user_id, case_id);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  kind text not null check (kind in ('document', 'image', 'recording', 'footage', 'record', 'report')),
  title text not null check (btrim(title) <> ''),
  source text not null check (btrim(source) <> ''),
  collected_at timestamptz not null,
  reliability text not null default 'unverified' check (reliability in ('verified', 'unverified', 'reported')),
  content text not null default '',
  extracted_dates text[] not null default '{}',
  extracted_places text[] not null default '{}',
  extracted_names text[] not null default '{}',
  user_id uuid not null default auth.uid(),
  user_name text not null default '',
  created_at timestamptz not null default now()
);
create index evidence_case_idx on public.evidence (case_id, collected_at);

create table public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  at timestamptz not null,
  title text not null check (btrim(title) <> ''),
  detail text not null default '',
  basis text not null default 'evidence' check (basis in ('evidence', 'ai')),
  evidence_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index timeline_events_case_idx on public.timeline_events (case_id, at);

create table public.flags (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  type text not null check (type in ('contradiction', 'connection')),
  summary text not null check (btrim(summary) <> ''),
  evidence_ids uuid[] not null default '{}',
  status text not null default 'needs-review' check (status in ('needs-review', 'confirmed', 'dismissed')),
  reviewed_by text,
  created_at timestamptz not null default now()
);
create index flags_case_idx on public.flags (case_id, created_at desc);

create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  reviewed text not null check (btrim(reviewed) <> ''),
  conclusion text not null check (btrim(conclusion) <> ''),
  reasoning text not null check (btrim(reasoning) <> ''),
  user_id uuid not null default auth.uid(),
  user_name text not null default '',
  created_at timestamptz not null default now()
);
create index decisions_case_idx on public.decisions (case_id, created_at desc);

create table public.footage_requests (
  id uuid primary key default gen_random_uuid(),
  ref text not null default '',
  case_id uuid not null references public.cases(id) on delete cascade,
  camera text not null check (btrim(camera) <> ''),
  from_at timestamptz not null,
  to_at timestamptz not null,
  authorization_ref text not null check (btrim(authorization_ref) <> ''),
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  reviewed_by text,
  user_id uuid not null default auth.uid(),
  user_name text not null default '',
  created_at timestamptz not null default now(),
  check (to_at > from_at)
);
create index footage_requests_case_idx on public.footage_requests (case_id, created_at desc);

create table public.access_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid not null default auth.uid(),
  user_name text not null default '',
  action text not null check (action in ('viewed', 'added', 'changed', 'exported')),
  target text not null check (btrim(target) <> ''),
  case_id uuid
);
create index access_log_case_idx on public.access_log (case_id, at desc);
create index access_log_user_idx on public.access_log (user_id, at desc);
create index access_log_at_idx on public.access_log (at desc);

-- Grants
grant select, update on public.profiles to authenticated;
grant select, insert, delete on public.user_roles to authenticated;
grant select, insert, update on public.cases to authenticated;
grant select, insert, delete on public.case_members to authenticated;
grant select, insert on public.evidence to authenticated;
grant update (extracted_dates, extracted_places, extracted_names) on public.evidence to authenticated;
grant select, insert on public.timeline_events to authenticated;
grant select, insert on public.flags to authenticated;
grant update (status) on public.flags to authenticated;
grant select, insert on public.decisions to authenticated;
grant select, insert on public.footage_requests to authenticated;
grant update (status) on public.footage_requests to authenticated;
grant select, insert on public.access_log to authenticated;
grant all on public.profiles, public.user_roles, public.cases, public.case_members, public.evidence,
  public.timeline_events, public.flags, public.decisions, public.footage_requests, public.access_log to service_role;

-- Helper functions
create function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid())
$$;

create function public.accessible_case_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select c.id from public.cases c
  where exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'senior_official')
     or exists (
       select 1 from public.case_members m
       join public.user_roles r on r.user_id = m.user_id
       where m.case_id = c.id and m.user_id = auth.uid()
     )
$$;

create function public.display_name(_user_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select coalesce(nullif(btrim(p.rank || ' ' || p.full_name), ''), nullif(p.email, ''))
     from public.profiles p where p.id = _user_id),
    'Unknown user')
$$;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_approved() from public, anon;
revoke execute on function public.accessible_case_ids() from public, anon;
revoke execute on function public.display_name(uuid) from public, anon, authenticated;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_approved() to authenticated, service_role;
grant execute on function public.accessible_case_ids() to authenticated, service_role;

-- Row level security
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.cases enable row level security;
alter table public.case_members enable row level security;
alter table public.evidence enable row level security;
alter table public.timeline_events enable row level security;
alter table public.flags enable row level security;
alter table public.decisions enable row level security;
alter table public.footage_requests enable row level security;
alter table public.access_log enable row level security;

create policy "Own profile or senior official reads" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'senior_official')));
create policy "Own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Own roles or senior official reads" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'senior_official')));
create policy "Senior official grants roles" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'senior_official')));
create policy "Senior official removes other people's roles" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'senior_official')) and user_id <> (select auth.uid()));

create policy "Case team reads cases" on public.cases for select to authenticated
  using (id in (select public.accessible_case_ids())
    or (lead_id = (select auth.uid()) and (select public.is_approved())));
create policy "Approved people open cases" on public.cases for insert to authenticated
  with check ((select public.is_approved()));
create policy "Case team updates cases" on public.cases for update to authenticated
  using (id in (select public.accessible_case_ids()))
  with check (id in (select public.accessible_case_ids()));

create policy "Case team reads members" on public.case_members for select to authenticated
  using (case_id in (select public.accessible_case_ids()));
create policy "Senior official adds members" on public.case_members for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'senior_official')));
create policy "Senior official removes members" on public.case_members for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'senior_official')));

create policy "Case team reads evidence" on public.evidence for select to authenticated
  using (case_id in (select public.accessible_case_ids()));
create policy "Case team adds evidence" on public.evidence for insert to authenticated
  with check (case_id in (select public.accessible_case_ids()));
create policy "Case team updates extracted details" on public.evidence for update to authenticated
  using (case_id in (select public.accessible_case_ids()))
  with check (case_id in (select public.accessible_case_ids()));

create policy "Case team reads timeline" on public.timeline_events for select to authenticated
  using (case_id in (select public.accessible_case_ids()));
create policy "Case team adds timeline events" on public.timeline_events for insert to authenticated
  with check (case_id in (select public.accessible_case_ids()));

create policy "Case team reads flags" on public.flags for select to authenticated
  using (case_id in (select public.accessible_case_ids()));
create policy "Case team adds flags" on public.flags for insert to authenticated
  with check (case_id in (select public.accessible_case_ids()) and status = 'needs-review');
create policy "Case team reviews flags" on public.flags for update to authenticated
  using (case_id in (select public.accessible_case_ids()))
  with check (case_id in (select public.accessible_case_ids()));

create policy "Case team reads decisions" on public.decisions for select to authenticated
  using (case_id in (select public.accessible_case_ids()));
create policy "Case team records decisions" on public.decisions for insert to authenticated
  with check (case_id in (select public.accessible_case_ids()));

create policy "Case team reads footage requests" on public.footage_requests for select to authenticated
  using (case_id in (select public.accessible_case_ids()));
create policy "Case team requests footage" on public.footage_requests for insert to authenticated
  with check (case_id in (select public.accessible_case_ids()) and status = 'pending');
create policy "Senior official decides footage requests" on public.footage_requests for update to authenticated
  using ((select public.has_role((select auth.uid()), 'senior_official')))
  with check ((select public.has_role((select auth.uid()), 'senior_official')));

create policy "Log visible to case team, author and senior officials" on public.access_log for select to authenticated
  using (user_id = (select auth.uid())
    or case_id in (select public.accessible_case_ids())
    or (select public.has_role((select auth.uid()), 'senior_official')));
create policy "Approved people write log entries" on public.access_log for insert to authenticated
  with check ((select public.is_approved())
    and (case_id is null or case_id in (select public.accessible_case_ids())));

-- Triggers
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, rank, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'rank', ''),
    coalesce(new.email, '')
  );
  perform pg_advisory_xact_lock(7426001);
  if not exists (select 1 from public.user_roles) then
    insert into public.user_roles (user_id, role) values (new.id, 'senior_official');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.stamp_author()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  new.user_name := public.display_name(auth.uid());
  return new;
end $$;
create trigger evidence_stamp before insert on public.evidence for each row execute function public.stamp_author();
create trigger decisions_stamp before insert on public.decisions for each row execute function public.stamp_author();
create trigger access_log_stamp before insert on public.access_log for each row execute function public.stamp_author();

create function public.stamp_case()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.code := 'SF-' || to_char(now(), 'YY') || '-' || lpad(nextval('public.case_code_seq')::text, 4, '0');
  new.lead_id := auth.uid();
  new.lead_name := public.display_name(auth.uid());
  return new;
end $$;
create trigger cases_stamp before insert on public.cases for each row execute function public.stamp_case();

create function public.add_lead_as_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.case_members (case_id, user_id) values (new.id, new.lead_id) on conflict do nothing;
  return new;
end $$;
create trigger cases_add_lead after insert on public.cases for each row execute function public.add_lead_as_member();

create function public.stamp_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.member_name := public.display_name(new.user_id);
  return new;
end $$;
create trigger case_members_stamp before insert on public.case_members for each row execute function public.stamp_member();

create function public.stamp_footage()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.ref := 'FR-' || lpad(nextval('public.footage_ref_seq')::text, 4, '0');
  new.user_id := auth.uid();
  new.user_name := public.display_name(auth.uid());
  return new;
end $$;
create trigger footage_stamp before insert on public.footage_requests for each row execute function public.stamp_footage();

create function public.stamp_reviewer()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.reviewed_by := public.display_name(auth.uid());
  return new;
end $$;
create trigger flags_reviewer before update of status on public.flags for each row execute function public.stamp_reviewer();
create trigger footage_reviewer before update of status on public.footage_requests for each row execute function public.stamp_reviewer();

create function public.log_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  label text;
  cid uuid;
  code text;
begin
  if tg_table_name = 'cases' then
    cid := new.id;
    label := 'Case file ' || new.code || ': ' || new.title;
    if tg_op = 'UPDATE' then label := label || ' set to ' || new.status; end if;
  else
    cid := new.case_id;
    select c.code into code from public.cases c where c.id = cid;
    if tg_table_name = 'evidence' then label := 'Evidence: ' || new.title;
    elsif tg_table_name = 'decisions' then label := 'Decision';
    elsif tg_table_name = 'timeline_events' then label := 'Timeline event: ' || new.title;
    elsif tg_table_name = 'case_members' then label := 'Team member: ' || new.member_name;
    elsif tg_table_name = 'flags' then
      label := 'Possible ' || new.type || ' flag';
      if tg_op = 'UPDATE' then label := label || ' set to ' || new.status; end if;
    elsif tg_table_name = 'footage_requests' then
      label := 'Footage request ' || new.ref || ' (' || new.camera || ')';
      if tg_op = 'UPDATE' then label := label || ' set to ' || new.status; end if;
    end if;
    label := label || ' on ' || coalesce(code, 'unknown case');
  end if;
  insert into public.access_log (user_id, user_name, action, target, case_id)
  values (auth.uid(), public.display_name(auth.uid()), case when tg_op = 'INSERT' then 'added' else 'changed' end, label, cid);
  return new;
end $$;

create trigger cases_log_insert after insert on public.cases for each row execute function public.log_change();
create trigger cases_log_update after update of status on public.cases for each row when (old.status is distinct from new.status) execute function public.log_change();
create trigger evidence_log after insert on public.evidence for each row execute function public.log_change();
create trigger decisions_log after insert on public.decisions for each row execute function public.log_change();
create trigger timeline_log after insert on public.timeline_events for each row execute function public.log_change();
create trigger members_log after insert on public.case_members for each row execute function public.log_change();
create trigger flags_log_insert after insert on public.flags for each row execute function public.log_change();
create trigger flags_log_update after update of status on public.flags for each row when (old.status is distinct from new.status) execute function public.log_change();
create trigger footage_log_insert after insert on public.footage_requests for each row execute function public.log_change();
create trigger footage_log_update after update of status on public.footage_requests for each row when (old.status is distinct from new.status) execute function public.log_change();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.stamp_author() from public, anon, authenticated;
revoke execute on function public.stamp_case() from public, anon, authenticated;
revoke execute on function public.add_lead_as_member() from public, anon, authenticated;
revoke execute on function public.stamp_member() from public, anon, authenticated;
revoke execute on function public.stamp_footage() from public, anon, authenticated;
revoke execute on function public.stamp_reviewer() from public, anon, authenticated;
revoke execute on function public.log_change() from public, anon, authenticated;