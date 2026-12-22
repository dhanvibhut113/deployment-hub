import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MapPin, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app-shell";
import { CaseStatusPill } from "@/components/status";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCaseStore } from "@/lib/case-store";
import { formatWhen } from "@/lib/format";
import { cn } from "@/lib/utils";

const description =
  "Open, pending and solved case files in one workspace, with evidence, timelines and flagged contradictions traced to their sources.";

export const Route = createFileRoute("/")({
  validateSearch: (search): { status?: string } => {
    const status = search["status"];
    return typeof status === "string" && status ? { status } : {};
  },
  head: () => ({
    meta: [
      { title: "Case files — The Stark Files" },
      { name: "description", content: description },
      { property: "og:title", content: "Case files — The Stark Files" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CasesPage,
});

const filters = [
  { value: undefined, label: "All" },
  { value: "open", label: "Open" },
  { value: "pending", label: "Pending" },
  { value: "solved", label: "Solved" },
] as const;

function CasesPage() {
  const { status } = Route.useSearch();
  const { cases, evidence, flags, footage } = useCaseStore();
  const shown = status ? cases.filter((c) => c.status === status) : cases;

  const stats = [
    { label: "Open cases", value: cases.filter((c) => c.status === "open").length },
    { label: "Items of evidence", value: evidence.length },
    { label: "Flags needing review", value: flags.filter((f) => f.status === "needs-review").length },
    { label: "Footage awaiting approval", value: footage.filter((f) => f.status === "pending").length },
  ];

  return (
    <>
      <PageHeader eyebrow="Workspace" title="Case files" action={<NewCaseDialog />}>
        Every record keeps its source, date and reliability. Suggestions from the assistant are
        leads to check, never conclusions.
      </PageHeader>

      <dl className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-card p-4">
            <dt className="label-mono text-muted-foreground">{s.label}</dt>
            <dd className="mt-2 font-display text-3xl">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {filters.map((f) => (
          <Link
            key={f.label}
            to="/"
            search={f.value ? { status: f.value } : {}}
            className={cn(
              "rounded-md border px-3 py-1.5 text-sm transition-colors",
              status === f.value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <ul className="space-y-3">
        {shown.map((c) => {
          const open = flags.filter((f) => f.caseId === c.id && f.status === "needs-review").length;
          return (
            <li key={c.id}>
              <Link
                to="/cases/$caseId"
                params={{ caseId: c.id }}
                className="group block rounded-md border border-border bg-card p-5 transition-colors hover:border-primary/60"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="label-mono text-muted-foreground">{c.code}</span>
                      <CaseStatusPill status={c.status} />
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-medium">{c.title}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{c.summary}</p>
                    <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" aria-hidden />
                        {c.location}
                      </span>
                      <span>Lead: {c.lead}</span>
                      <span>Opened {formatWhen(c.opened)}</span>
                      {open > 0 ? <span className="text-warning">{open} to review</span> : null}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden />
                </div>
              </Link>
            </li>
          );
        })}
        {shown.length === 0 ? (
          <li className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No case files with this status.
          </li>
        ) : null}
      </ul>
    </>
  );
}

function NewCaseDialog() {
  const { addCase } = useCaseStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [summary, setSummary] = useState("");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          New case file
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const created = addCase({ title: title.trim(), location: location.trim(), summary: summary.trim() });
            setOpen(false);
            setTitle("");
            setLocation("");
            setSummary("");
            toast.success(`Case file ${created.code} created`);
            void navigate({ to: "/cases/$caseId", params: { caseId: created.id } });
          }}
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-medium">New case file</DialogTitle>
            <DialogDescription>You will be recorded as the lead investigator.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="case-title">Title</Label>
            <Input id="case-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="case-location">Location</Label>
            <Input id="case-location" required value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="case-summary">Summary</Label>
            <Textarea id="case-summary" required rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="submit">Create case file</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
