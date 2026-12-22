import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Camera, Database, FileText, Image as ImageIcon, Lock, Mic, Newspaper, Plus, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Empty } from "@/components/app-shell";
import { AiPill, CaseStatusPill, FlagStatusPill, Pill, ReliabilityPill } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { analyzeEvidence, compareCaseEvidence } from "@/lib/analysis.functions";
import {
  allEvidenceQuery,
  caseQuery,
  casesQuery,
  decisionsQuery,
  evidenceQuery,
  flagsQuery,
  logQuery,
  membersQuery,
  meQuery,
  messageOf,
  peopleQuery,
  statsQuery,
  timelineQuery,
} from "@/lib/data";
import { formatWhen } from "@/lib/format";
import { CASE_STATUSES, EVIDENCE_KINDS, RELIABILITY, type EvidenceRow } from "@/lib/types";

const TABS = ["evidence", "timeline", "flags", "decisions", "team"] as const;

export const Route = createFileRoute("/_authenticated/cases/$caseId")({
  validateSearch: (search): { tab?: string } => {
    const tab = search["tab"];
    return typeof tab === "string" && tab ? { tab } : {};
  },
  loader: ({ context, params }) => {
    const q = context.queryClient;
    return Promise.all([
      q.ensureQueryData(caseQuery(params.caseId)),
      q.ensureQueryData(evidenceQuery(params.caseId)),
      q.ensureQueryData(timelineQuery(params.caseId)),
      q.ensureQueryData(flagsQuery(params.caseId)),
      q.ensureQueryData(decisionsQuery(params.caseId)),
      q.ensureQueryData(membersQuery(params.caseId)),
      q.ensureQueryData(allEvidenceQuery),
      q.ensureQueryData(casesQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Case file — The Stark Files" },
      { name: "description", content: "Evidence, timeline, flags and decisions for one investigation." },
      { property: "og:title", content: "Case file — The Stark Files" },
      { property: "og:description", content: "Evidence, timeline, flags and decisions for one investigation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CasePage,
});

const kindIcon: Record<string, typeof FileText> = {
  document: FileText,
  image: ImageIcon,
  recording: Mic,
  footage: Camera,
  record: Database,
  report: Newspaper,
};

function useRefresh() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of ["cases", "stats", "evidence", "timeline", "flags", "decisions", "members", "log"]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
}

function CasePage() {
  const { caseId } = Route.useParams();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const refresh = useRefresh();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: file } = useSuspenseQuery(caseQuery(caseId));
  const { data: evidence } = useSuspenseQuery(evidenceQuery(caseId));
  const { data: timeline } = useSuspenseQuery(timelineQuery(caseId));
  const { data: flags } = useSuspenseQuery(flagsQuery(caseId));
  const { data: decisions } = useSuspenseQuery(decisionsQuery(caseId));
  const { data: members } = useSuspenseQuery(membersQuery(caseId));
  const { data: allEvidence } = useSuspenseQuery(allEvidenceQuery);
  const { data: cases } = useSuspenseQuery(casesQuery);
  const found = Boolean(file);

  // Opening a case file is itself recorded in the access log.
  useEffect(() => {
    if (!found) return;
    void supabase
      .from("access_log")
      .insert({ action: "viewed", target: "Case file opened", case_id: caseId })
      .then(({ error }) => {
        if (error) console.error("view was not logged", error.message);
      });
  }, [caseId, found]);

  const setStatus = useMutation({
    mutationFn: async (status: string) => {
      const { error } = await supabase.from("cases").update({ status }).eq("id", caseId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      refresh();
      toast.success("Status updated and logged");
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  const reviewFlag = useMutation({
    mutationFn: async (input: { id: string; status: "confirmed" | "dismissed" }) => {
      const { error } = await supabase.from("flags").update({ status: input.status }).eq("id", input.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: (_, input) => {
      refresh();
      toast.success(input.status === "confirmed" ? "Marked as confirmed and logged" : "Flag dismissed and logged");
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  const compareFn = useServerFn(compareCaseEvidence);
  const compare = useMutation({
    mutationFn: () => compareFn({ data: { caseId } }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      refresh();
      toast.success(result.added === 0 ? "Nothing new stood out" : `${result.added} possible ${result.added === 1 ? "flag" : "flags"} added for review`);
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  if (!file) {
    return (
      <div className="rounded-md border border-dashed border-border p-10 text-center">
        <h1 className="font-display text-2xl">Case file not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">It may not exist, or you may not be assigned to it.</p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/cases">Back to case files</Link>
        </Button>
      </div>
    );
  }

  const active = TABS.find((t) => t === tab) ?? "evidence";
  const sources = (ids: string[]) => {
    const items = ids.map((id) => allEvidence.find((e) => e.id === id) ?? evidence.find((e) => e.id === id)).filter((e): e is EvidenceRow => Boolean(e));
    if (items.length === 0) return null;
    return (
      <p className="mt-2 text-xs text-muted-foreground">
        <span className="label-mono">Sources: </span>
        {items
          .map((e) => {
            const other = e.case_id !== caseId ? cases.find((c) => c.id === e.case_id) : undefined;
            return other ? `${e.title} (${other.code})` : e.title;
          })
          .join(" · ")}
      </p>
    );
  };

  return (
    <>
      <Link to="/cases" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        All case files
      </Link>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div className="min-w-0 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label-mono text-primary">{file.code}</span>
            <CaseStatusPill status={file.status} />
          </div>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight md:text-4xl">{file.title}</h1>
          {file.summary ? <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{file.summary}</p> : null}
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            {file.location ? <span>{file.location}</span> : null}
            <span>Lead: {file.lead_name}</span>
            <span>Opened {formatWhen(file.opened_on)}</span>
          </p>
        </div>
        <div className="w-40 space-y-1.5">
          <Label htmlFor="case-status" className="label-mono text-muted-foreground">
            Status
          </Label>
          <Select value={file.status} onValueChange={(v) => setStatus.mutate(v)}>
            <SelectTrigger id="case-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CASE_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      <Tabs value={active} onValueChange={(v) => void navigate({ to: ".", search: { tab: v }, replace: true })}>
        <TabsList className="mb-6 h-auto flex-wrap justify-start">
          <TabsTrigger value="evidence">Evidence ({evidence.length})</TabsTrigger>
          <TabsTrigger value="timeline">Timeline ({timeline.length})</TabsTrigger>
          <TabsTrigger value="flags">Flags ({flags.length})</TabsTrigger>
          <TabsTrigger value="decisions">Decisions ({decisions.length})</TabsTrigger>
          <TabsTrigger value="team">Team ({members.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="evidence" className="space-y-3">
          <div className="flex justify-end">
            <AddEvidenceDialog caseId={caseId} onDone={refresh} />
          </div>
          {evidence.length === 0 ? <Empty>No evidence has been added to this case file yet.</Empty> : null}
          {evidence.map((e) => (
            <EvidenceCard key={e.id} item={e} onDone={refresh} />
          ))}
        </TabsContent>

        <TabsContent value="timeline" className="space-y-6">
          <AddEventForm caseId={caseId} evidence={evidence} onDone={refresh} />
          {timeline.length === 0 ? <Empty>No events on the timeline yet.</Empty> : null}
          <ol className="relative space-y-6 border-l border-border pl-6">
            {timeline.map((t) => (
              <li key={t.id} className="relative">
                <span className={`absolute top-1.5 -left-[1.8rem] size-2.5 rounded-full ${t.basis === "ai" ? "bg-info" : "bg-primary"}`} aria-hidden />
                <div className="flex flex-wrap items-center gap-2">
                  <time className="label-mono text-muted-foreground">{formatWhen(t.at)}</time>
                  {t.basis === "ai" ? <AiPill>AI-suggested, unverified</AiPill> : <Pill tone="muted">Entered by investigator</Pill>}
                </div>
                <h3 className="mt-1 font-medium">{t.title}</h3>
                {t.detail ? <p className="text-sm text-muted-foreground">{t.detail}</p> : null}
                {sources(t.evidence_ids)}
              </li>
            ))}
          </ol>
        </TabsContent>

        <TabsContent value="flags" className="space-y-3">
          <div className="grid gap-3 rounded-md border border-info/30 bg-info/5 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <p className="text-sm text-muted-foreground">
              Flags are possible contradictions or connections found by comparing this case's
              records with each other and with solved cases you can access. They are leads to
              check against the sources, not findings.
            </p>
            <Button variant="outline" disabled={compare.isPending} onClick={() => compare.mutate()}>
              <Sparkles aria-hidden />
              {compare.isPending ? "Comparing…" : "Compare evidence"}
            </Button>
          </div>
          {flags.length === 0 ? <Empty>Nothing has been flagged in this case file.</Empty> : null}
          {flags.map((f) => (
            <article key={f.id} className="rounded-md border border-border bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone={f.type === "contradiction" ? "danger" : "info"}>Possible {f.type}</Pill>
                <AiPill>AI suggestion — not proof</AiPill>
                <FlagStatusPill status={f.status} />
              </div>
              <p className="mt-3 leading-relaxed">{f.summary}</p>
              {sources(f.evidence_ids)}
              {f.reviewed_by ? <p className="mt-2 text-xs text-muted-foreground">Reviewed by {f.reviewed_by}</p> : null}
              {f.status === "needs-review" ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" disabled={reviewFlag.isPending} onClick={() => reviewFlag.mutate({ id: f.id, status: "confirmed" })}>
                    Confirm after review
                  </Button>
                  <Button size="sm" variant="outline" disabled={reviewFlag.isPending} onClick={() => reviewFlag.mutate({ id: f.id, status: "dismissed" })}>
                    Dismiss
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
        </TabsContent>

        <TabsContent value="decisions" className="space-y-6">
          <DecisionForm caseId={caseId} onDone={refresh} />
          {decisions.length === 0 ? <Empty>No decisions recorded yet.</Empty> : null}
          <ul className="space-y-3">
            {decisions.map((d) => (
              <li key={d.id} className="rounded-md border border-border bg-card p-5">
                <p className="label-mono text-muted-foreground">
                  {formatWhen(d.created_at)} · {d.user_name}
                </p>
                <p className="mt-2 font-display text-xl">{d.conclusion}</p>
                <dl className="mt-3 space-y-2 text-sm">
                  <div>
                    <dt className="label-mono text-muted-foreground">Reviewed</dt>
                    <dd>{d.reviewed}</dd>
                  </div>
                  <div>
                    <dt className="label-mono text-muted-foreground">Reasoning</dt>
                    <dd className="leading-relaxed text-muted-foreground">{d.reasoning}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="team" className="space-y-4">
          <TeamPanel caseId={caseId} isSenior={Boolean(me?.isSenior)} leadId={file.lead_id} onDone={refresh} />
        </TabsContent>
      </Tabs>
    </>
  );
}

function EvidenceCard({ item, onDone }: { item: EvidenceRow; onDone: () => void }) {
  const Icon = kindIcon[item.kind] ?? FileText;
  const label = EVIDENCE_KINDS.find((k) => k.value === item.kind)?.label ?? item.kind;
  const details = [
    ["Dates", item.extracted_dates],
    ["Places", item.extracted_places],
    ["Names", item.extracted_names],
  ] as const;
  const hasDetails = details.some(([, values]) => values.length > 0);
  const analyzeFn = useServerFn(analyzeEvidence);
  const analyze = useMutation({
    mutationFn: () => analyzeFn({ data: { evidenceId: item.id } }),
    onSuccess: (result) => {
      if (!result.ok) return void toast.error(result.error);
      onDone();
      toast.success(`Details pulled out${result.added ? `, ${result.added} suggested timeline ${result.added === 1 ? "event" : "events"} added` : ""}`);
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  return (
    <article className="rounded-md border border-border bg-card p-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label-mono text-muted-foreground">{label}</span>
            <ReliabilityPill value={item.reliability} />
            <Pill tone="muted">
              <Lock className="size-3" aria-hidden />
              Original preserved
            </Pill>
          </div>
          <h3 className="mt-1.5 text-lg font-medium">{item.title}</h3>
          <p className="text-xs text-muted-foreground">
            {item.source} · collected {formatWhen(item.collected_at)} · added by {item.user_name}
          </p>
          {item.content ? (
            <blockquote className="mt-3 border-l-2 border-primary/50 pl-3 font-display text-lg leading-snug whitespace-pre-wrap">
              {item.content}
            </blockquote>
          ) : null}
          {hasDetails ? (
            <div className="mt-4 rounded-md bg-muted/60 p-3">
              <AiPill>Details pulled out by AI — check against the original</AiPill>
              <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
                {details.map(([name, values]) =>
                  values.length > 0 ? (
                    <div key={name}>
                      <dt className="label-mono text-muted-foreground">{name}</dt>
                      {values.map((v) => (
                        <dd key={v}>{v}</dd>
                      ))}
                    </div>
                  ) : null,
                )}
              </dl>
            </div>
          ) : item.content ? (
            <Button size="sm" variant="outline" className="mt-4" disabled={analyze.isPending} onClick={() => analyze.mutate()}>
              <Sparkles aria-hidden />
              {analyze.isPending ? "Reading…" : "Pull out dates, places and names"}
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function AddEvidenceDialog({ caseId, onDone }: { caseId: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("document");
  const [reliability, setReliability] = useState("unverified");
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("");
  const [collected, setCollected] = useState("");
  const [content, setContent] = useState("");
  const analyzeFn = useServerFn(analyzeEvidence);

  const add = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("evidence")
        .insert({
          case_id: caseId,
          kind,
          reliability,
          title: title.trim(),
          source: source.trim(),
          collected_at: new Date(collected).toISOString(),
          content: content.trim(),
        })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data.id;
    },
    onSuccess: (id) => {
      onDone();
      setOpen(false);
      setTitle("");
      setSource("");
      setCollected("");
      setContent("");
      toast.success("Evidence added and logged");
      if (!content.trim()) return;
      // The assistant reads the saved record in the background; its findings arrive as labelled suggestions.
      void analyzeFn({ data: { evidenceId: id } })
        .then((result) => {
          if (result.ok) onDone();
          else toast.error(result.error);
        })
        .catch((e: unknown) => toast.error(messageOf(e)));
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          Add evidence
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            add.mutate();
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-medium">Add evidence</DialogTitle>
            <DialogDescription>
              The original text is kept exactly as entered and cannot be changed afterwards.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="e-kind">Type</Label>
              <Select value={kind} onValueChange={setKind}>
                <SelectTrigger id="e-kind">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVIDENCE_KINDS.map((k) => (
                    <SelectItem key={k.value} value={k.value}>
                      {k.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="e-reliability">Reliability</Label>
              <Select value={reliability} onValueChange={setReliability}>
                <SelectTrigger id="e-reliability">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RELIABILITY.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="e-title">Title</Label>
            <Input id="e-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="e-source">Source</Label>
            <Input id="e-source" required placeholder="Where it came from and who collected it" value={source} onChange={(e) => setSource(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="e-collected">Collected on</Label>
            <Input id="e-collected" type="datetime-local" required value={collected} onChange={(e) => setCollected(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="e-content">Text, transcript or description</Label>
            <Textarea id="e-content" required rows={6} value={content} onChange={(e) => setContent(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={add.isPending}>
              Add evidence
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddEventForm({ caseId, evidence, onDone }: { caseId: string; evidence: EvidenceRow[]; onDone: () => void }) {
  const [at, setAt] = useState("");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [sourceId, setSourceId] = useState("");
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("timeline_events").insert({
        case_id: caseId,
        at: new Date(at).toISOString(),
        title: title.trim(),
        detail: detail.trim(),
        basis: "evidence",
        evidence_ids: [sourceId],
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      onDone();
      setAt("");
      setTitle("");
      setDetail("");
      toast.success("Event added and logged");
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  if (evidence.length === 0) return null;
  return (
    <form
      className="grid gap-4 rounded-md border border-border bg-card p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!sourceId) return void toast.error("Choose the record this event comes from.");
        add.mutate();
      }}
    >
      <h2 className="font-display text-xl sm:col-span-2">Add an event</h2>
      <div className="space-y-2">
        <Label htmlFor="t-at">When</Label>
        <Input id="t-at" type="datetime-local" required value={at} onChange={(e) => setAt(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="t-source">Source record</Label>
        <Select value={sourceId} onValueChange={setSourceId}>
          <SelectTrigger id="t-source">
            <SelectValue placeholder="Choose a record" />
          </SelectTrigger>
          <SelectContent>
            {evidence.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="t-title">What happened</Label>
        <Input id="t-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="t-detail">Detail</Label>
        <Input id="t-detail" value={detail} onChange={(e) => setDetail(e.target.value)} />
      </div>
      <div>
        <Button type="submit" disabled={add.isPending}>
          Add event
        </Button>
      </div>
    </form>
  );
}

function DecisionForm({ caseId, onDone }: { caseId: string; onDone: () => void }) {
  const [reviewed, setReviewed] = useState("");
  const [conclusion, setConclusion] = useState("");
  const [reasoning, setReasoning] = useState("");
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("decisions")
        .insert({ case_id: caseId, reviewed: reviewed.trim(), conclusion: conclusion.trim(), reasoning: reasoning.trim() });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      onDone();
      setReviewed("");
      setConclusion("");
      setReasoning("");
      toast.success("Decision recorded and logged");
    },
    onError: (e) => toast.error(messageOf(e)),
  });
  return (
    <form
      className="space-y-4 rounded-md border border-border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <h2 className="font-display text-xl">Record a decision</h2>
      <div className="space-y-2">
        <Label htmlFor="d-reviewed">What you reviewed</Label>
        <Input id="d-reviewed" required value={reviewed} onChange={(e) => setReviewed(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="d-conclusion">What you concluded</Label>
        <Input id="d-conclusion" required value={conclusion} onChange={(e) => setConclusion(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="d-reasoning">Why</Label>
        <Textarea id="d-reasoning" required rows={3} value={reasoning} onChange={(e) => setReasoning(e.target.value)} />
      </div>
      <Button type="submit" disabled={add.isPending}>
        Record decision
      </Button>
    </form>
  );
}

function TeamPanel({ caseId, isSenior, leadId, onDone }: { caseId: string; isSenior: boolean; leadId: string; onDone: () => void }) {
  const { data: members } = useSuspenseQuery(membersQuery(caseId));
  const people = useQuery({ ...peopleQuery, enabled: isSenior });
  const [userId, setUserId] = useState("");
  const candidates = (people.data ?? []).filter((p) => p.isApproved && !members.some((m) => m.user_id === p.id));

  const change = useMutation({
    mutationFn: async (input: { add: string } | { remove: string }) => {
      const result =
        "add" in input
          ? await supabase.from("case_members").insert({ case_id: caseId, user_id: input.add })
          : await supabase.from("case_members").delete().eq("case_id", caseId).eq("user_id", input.remove);
      if (result.error) throw new Error(result.error.message);
    },
    onSuccess: () => {
      onDone();
      setUserId("");
      toast.success("Team updated");
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Only the people listed here and senior officials can see this case file.
        {isSenior ? "" : " A senior official adds or removes investigators."}
      </p>
      {isSenior ? (
        <form
          className="grid gap-3 rounded-md border border-border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (userId) change.mutate({ add: userId });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="m-user">Add an approved investigator</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger id="m-user">
                <SelectValue placeholder={candidates.length ? "Choose a person" : "Nobody else to add"} />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={!userId || change.isPending}>
            Add to case
          </Button>
        </form>
      ) : null}
      <ul className="divide-y divide-border rounded-md border border-border bg-card">
        {members.map((m) => (
          <li key={m.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                <span className="truncate">{m.member_name}</span>
                {m.user_id === leadId ? <Pill tone="warning">Lead</Pill> : null}
              </p>
              <p className="text-xs text-muted-foreground">Added {formatWhen(m.added_at)}</p>
            </div>
            {isSenior && m.user_id !== leadId ? (
              <Button size="sm" variant="outline" disabled={change.isPending} onClick={() => change.mutate({ remove: m.user_id })}>
                Remove
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
