import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Camera, FileText, Image as ImageIcon, Database, Mic, Newspaper, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AiPill, CaseStatusPill, FlagStatusPill, Pill, ReliabilityPill } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useCaseStore } from "@/lib/case-store";
import { formatWhen } from "@/lib/format";
import type { Evidence, EvidenceKind } from "@/lib/sample-data";

const description =
  "Evidence, timeline, flagged contradictions and recorded decisions for one investigation, each traced to its source.";

const TABS = ["evidence", "timeline", "flags", "decisions"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/cases/$caseId")({
  validateSearch: (search): { tab?: string } => {
    const tab = search["tab"];
    return typeof tab === "string" && tab ? { tab } : {};
  },
  head: () => ({
    meta: [
      { title: "Case file — The Stark Files" },
      { name: "description", content: description },
      { property: "og:title", content: "Case file — The Stark Files" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CasePage,
});

const kindMeta: Record<EvidenceKind, { label: string; icon: typeof FileText }> = {
  document: { label: "Document", icon: FileText },
  image: { label: "Image", icon: ImageIcon },
  recording: { label: "Recording", icon: Mic },
  footage: { label: "Camera footage", icon: Camera },
  record: { label: "Database record", icon: Database },
  report: { label: "Context report", icon: Newspaper },
};

function CasePage() {
  const { caseId } = Route.useParams();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const store = useCaseStore();
  const file = store.cases.find((c) => c.id === caseId);

  if (!file) {
    return (
      <div className="rounded-md border border-dashed border-border p-10 text-center">
        <h1 className="font-display text-2xl">Case file not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">It may have been removed, or you may not have access to it.</p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/">Back to case files</Link>
        </Button>
      </div>
    );
  }

  const active: Tab = TABS.find((t) => t === tab) ?? "evidence";
  const evidence = store.evidence.filter((e) => e.caseId === caseId);
  const timeline = store.timeline.filter((t) => t.caseId === caseId).sort((a, b) => a.at.localeCompare(b.at));
  const flags = store.flags.filter((f) => f.caseId === caseId);
  const decisions = store.decisions.filter((d) => d.caseId === caseId);
  const byId = (id: string) => store.evidence.find((e) => e.id === id);

  return (
    <>
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        All case files
      </Link>
      <header className="mb-8 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label-mono text-primary">{file.code}</span>
          <CaseStatusPill status={file.status} />
        </div>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight md:text-4xl">{file.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{file.summary}</p>
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <span>{file.location}</span>
          <span>Lead: {file.lead}</span>
          <span>Opened {formatWhen(file.opened)}</span>
        </p>
      </header>

      <Tabs value={active} onValueChange={(v) => void navigate({ to: ".", search: { tab: v }, replace: true })}>
        <TabsList className="mb-6 h-auto flex-wrap justify-start">
          <TabsTrigger value="evidence">Evidence ({evidence.length})</TabsTrigger>
          <TabsTrigger value="timeline">Timeline ({timeline.length})</TabsTrigger>
          <TabsTrigger value="flags">Flags ({flags.length})</TabsTrigger>
          <TabsTrigger value="decisions">Decisions ({decisions.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="evidence" className="space-y-3">
          {evidence.length === 0 ? <Empty>No evidence has been added to this case file yet.</Empty> : null}
          {evidence.map((e) => (
            <EvidenceCard key={e.id} item={e} />
          ))}
        </TabsContent>

        <TabsContent value="timeline">
          {timeline.length === 0 ? <Empty>No events on the timeline yet.</Empty> : null}
          <ol className="relative space-y-6 border-l border-border pl-6">
            {timeline.map((t) => (
              <li key={t.id} className="relative">
                <span className={`absolute top-1.5 -left-[1.8rem] size-2.5 rounded-full ${t.basis === "ai" ? "bg-info" : "bg-primary"}`} aria-hidden />
                <div className="flex flex-wrap items-center gap-2">
                  <time className="label-mono text-muted-foreground">{formatWhen(t.at)}</time>
                  {t.basis === "ai" ? <AiPill>AI-suggested, unverified</AiPill> : <Pill tone="muted">From evidence</Pill>}
                </div>
                <h3 className="mt-1 font-medium">{t.title}</h3>
                <p className="text-sm text-muted-foreground">{t.detail}</p>
                <Sources ids={t.evidenceIds} byId={byId} />
              </li>
            ))}
          </ol>
        </TabsContent>

        <TabsContent value="flags" className="space-y-3">
          <p className="rounded-md border border-info/30 bg-info/5 p-3 text-sm text-muted-foreground">
            Flags are possible contradictions or connections found by comparing records. They are
            leads for an investigator to check against the sources, not findings.
          </p>
          {flags.length === 0 ? <Empty>Nothing has been flagged in this case file.</Empty> : null}
          {flags.map((f) => {
            const related = f.relatedCaseId ? store.cases.find((c) => c.id === f.relatedCaseId) : undefined;
            return (
              <article key={f.id} className="rounded-md border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={f.type === "contradiction" ? "danger" : "info"}>
                    Possible {f.type}
                  </Pill>
                  <FlagStatusPill status={f.status} />
                </div>
                <p className="mt-3 leading-relaxed">{f.summary}</p>
                <Sources ids={f.evidenceIds} byId={byId} />
                {related ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Related solved case:{" "}
                    <Link to="/cases/$caseId" params={{ caseId: related.id }} className="text-primary underline-offset-4 hover:underline">
                      {related.code} — {related.title}
                    </Link>
                  </p>
                ) : null}
                {f.status === "needs-review" ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => { store.setFlagStatus(f.id, "confirmed"); toast.success("Marked as confirmed and logged"); }}>
                      Confirm after review
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { store.setFlagStatus(f.id, "dismissed"); toast("Flag dismissed and logged"); }}>
                      Dismiss
                    </Button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </TabsContent>

        <TabsContent value="decisions" className="space-y-6">
          <DecisionForm caseId={caseId} />
          {decisions.length === 0 ? <Empty>No decisions recorded yet.</Empty> : null}
          <ul className="space-y-3">
            {decisions.map((d) => (
              <li key={d.id} className="rounded-md border border-border bg-card p-5">
                <p className="label-mono text-muted-foreground">
                  {formatWhen(d.at)} · {d.author}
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
      </Tabs>
    </>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{children}</p>;
}

function Sources({ ids, byId }: { ids: string[]; byId: (id: string) => Evidence | undefined }) {
  const items = ids.map(byId).filter((e): e is Evidence => Boolean(e));
  if (items.length === 0) return null;
  return (
    <p className="mt-2 text-xs text-muted-foreground">
      <span className="label-mono">Sources: </span>
      {items.map((e) => e.title).join(" · ")}
    </p>
  );
}

function EvidenceCard({ item }: { item: Evidence }) {
  const { label, icon: Icon } = kindMeta[item.kind];
  const details = [
    ["Dates", item.extracted.dates],
    ["Places", item.extracted.places],
    ["Names", item.extracted.names],
  ] as const;
  const hasDetails = details.some(([, values]) => values.length > 0);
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
            {item.source} · collected {formatWhen(item.collected)}
          </p>
          <blockquote className="mt-3 border-l-2 border-primary/50 pl-3 font-display text-lg leading-snug">
            {item.excerpt}
          </blockquote>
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
          ) : null}
        </div>
      </div>
    </article>
  );
}

function DecisionForm({ caseId }: { caseId: string }) {
  const { addDecision } = useCaseStore();
  const [reviewed, setReviewed] = useState("");
  const [conclusion, setConclusion] = useState("");
  const [reasoning, setReasoning] = useState("");
  return (
    <form
      className="space-y-4 rounded-md border border-border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        addDecision({ caseId, reviewed: reviewed.trim(), conclusion: conclusion.trim(), reasoning: reasoning.trim() });
        setReviewed("");
        setConclusion("");
        setReasoning("");
        toast.success("Decision recorded and logged");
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
      <Button type="submit">Record decision</Button>
    </form>
  );
}
