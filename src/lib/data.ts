import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

type Result<T> = { data: T | null; error: { message: string } | null };

async function list<T>(query: PromiseLike<Result<T[]>>): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async () => {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return null;
    const [profile, roles] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    if (profile.error) throw new Error(profile.error.message);
    if (roles.error) throw new Error(roles.error.message);
    const roleNames = (roles.data ?? []).map((r) => r.role);
    const p = profile.data;
    const displayName = [p?.rank, p?.full_name].filter(Boolean).join(" ") || user.email || "Signed in";
    return {
      id: user.id,
      email: user.email ?? "",
      fullName: p?.full_name ?? "",
      rank: p?.rank ?? "",
      displayName,
      isApproved: roleNames.length > 0,
      isSenior: roleNames.includes("senior_official"),
    };
  },
});
export type Me = NonNullable<Awaited<ReturnType<NonNullable<typeof meQuery.queryFn>>>>;

export const casesQuery = queryOptions({
  queryKey: ["cases"],
  queryFn: () => list(supabase.from("cases").select("*").order("created_at", { ascending: false }).order("id")),
});

export const caseQuery = (caseId: string) =>
  queryOptions({
    queryKey: ["cases", caseId],
    queryFn: async () => {
      const { data, error } = await supabase.from("cases").select("*").eq("id", caseId).maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

async function count(table: "evidence" | "footage_requests", status?: string): Promise<number> {
  let q = supabase.from(table).select("id", { count: "exact", head: true });
  if (status) q = q.eq("status", status);
  const { count: n, error } = await q;
  if (error) throw new Error(error.message);
  return n ?? 0;
}

export const statsQuery = queryOptions({
  queryKey: ["stats"],
  queryFn: async () => {
    const [evidence, footagePending, openFlags] = await Promise.all([
      count("evidence"),
      count("footage_requests", "pending"),
      list(supabase.from("flags").select("case_id").eq("status", "needs-review").order("id").limit(1000)),
    ]);
    const flagsByCase: Record<string, number> = {};
    for (const f of openFlags) flagsByCase[f.case_id] = (flagsByCase[f.case_id] ?? 0) + 1;
    return { evidence, footagePending, openFlags: openFlags.length, flagsByCase };
  },
});

export const evidenceQuery = (caseId: string) =>
  queryOptions({
    queryKey: ["evidence", caseId],
    queryFn: () => list(supabase.from("evidence").select("*").eq("case_id", caseId).order("collected_at").order("id")),
  });

// Search and source lookups read the newest 1,000 records the signed-in person may see.
export const allEvidenceQuery = queryOptions({
  queryKey: ["evidence", "all"],
  queryFn: () =>
    list(supabase.from("evidence").select("*").order("created_at", { ascending: false }).order("id").limit(1000)),
});

export const timelineQuery = (caseId: string) =>
  queryOptions({
    queryKey: ["timeline", caseId],
    queryFn: () => list(supabase.from("timeline_events").select("*").eq("case_id", caseId).order("at").order("id")),
  });

export const flagsQuery = (caseId: string) =>
  queryOptions({
    queryKey: ["flags", caseId],
    queryFn: () =>
      list(supabase.from("flags").select("*").eq("case_id", caseId).order("created_at", { ascending: false }).order("id")),
  });

export const decisionsQuery = (caseId: string) =>
  queryOptions({
    queryKey: ["decisions", caseId],
    queryFn: () =>
      list(supabase.from("decisions").select("*").eq("case_id", caseId).order("created_at", { ascending: false }).order("id")),
  });

export const membersQuery = (caseId: string) =>
  queryOptions({
    queryKey: ["members", caseId],
    queryFn: () => list(supabase.from("case_members").select("*").eq("case_id", caseId).order("added_at").order("user_id")),
  });

export const footageQuery = queryOptions({
  queryKey: ["footage"],
  queryFn: () =>
    list(supabase.from("footage_requests").select("*").order("created_at", { ascending: false }).order("id").limit(200)),
});

export const logQuery = queryOptions({
  queryKey: ["log"],
  queryFn: () => list(supabase.from("access_log").select("*").order("at", { ascending: false }).order("id", { ascending: false }).limit(200)),
});

export const peopleQuery = queryOptions({
  queryKey: ["people"],
  queryFn: async () => {
    const [profiles, roles] = await Promise.all([
      list(supabase.from("profiles").select("*").order("created_at").order("id")),
      list(supabase.from("user_roles").select("user_id, role")),
    ]);
    return profiles.map((p) => {
      const mine = roles.filter((r) => r.user_id === p.id).map((r) => r.role);
      return {
        ...p,
        displayName: [p.rank, p.full_name].filter(Boolean).join(" ") || p.email,
        isSenior: mine.includes("senior_official"),
        isApproved: mine.length > 0,
      };
    });
  },
});

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
