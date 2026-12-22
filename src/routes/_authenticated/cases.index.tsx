import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MapPin, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Empty, PageHeader } from "@/components/app-shell";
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
import { supabase } from "@/integrations/supabase/client";
import { casesQuery, messageOf, statsQuery } from "@/lib/data";
import { formatWhen } from "@/lib/format";
import { CASE_STATUSES } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/cases/")({
  validateSearch: (search): { status?: string } => {
    const status = search["status"];
    return typeof status === "string" && status ? { status } : {};
  },
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(casesQuery), context.queryClient.ensureQueryData(statsQuery)]),
  head: () => ({
    meta: [
      { title: "Case files — The Stark Files" },
      { name: "description", content: "The case files you are assigned to." },
      { property: "og:title", content: "Case files — The Stark Files" },
      { property: "og:description", content: "The case files you are assigned to." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CasesPage,
});

function CasesPage() {
  const { status } = Route.useSearch();
  const { data: cases } = useSuspenseQuery(casesQuery);
  const { data: stats } = useSuspenseQuery(statsQuery);
  const shown = status ? cases.filter((c) => c.status === status) : cases;

  const tiles = [
    { label: "Open cases", value: cases.filter((c) => c.status === "open").length },
    { label: "Items of evidence", value: stats.evidence },
    { label: "Flags needing review", value: stats.openFlags },
    { label: "Footage awaiting approval", value: stats.footagePending },
  ];

  return (
    <>
      <PageHeader eyebrow="Workspace" title="Case files" action={<NewCaseDialog />}>
        The cases you are assigned to. Every record keeps its source, date and reliability, and
        suggestions from the assistant are leads to check, never conclusions.
      </PageHeader>

      <dl className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-4">
        {tiles.map((s) => (
          <div key={s.label} className="bg-card p-4">
            <dt className="label-mono text-muted-foreground">{s.label}</dt>
            <dd className="mt-2 font-display text-3xl">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {[{ value: undefined, label: "All" }, ...CASE_STATUSES].map((f) => (
          <Link
            key={f.label}
            to="/cases"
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
          const open = stats.flagsByCase[c.id] ?? 0;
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
                    {c.summary ? <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{c.summary}</p> : null}
                    <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                      {c.location ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5" aria-hidden />
                          {c.location}
                        </span>
                      ) : null}
                      <span>Lead: {c.lead_name}</span>
                      <span>Opened {formatWhen(c.opened_on)}</span>
                      {open > 0 ? <span className="text-warning">{open} to review</span> : null}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 ? (
        <Empty>
          {cases.length === 0
            ? "You are not on any case yet. Open a new case file, or ask a senior official to add you to one."
            : "No case files with this status."}
        </Empty>
      ) : null}
    </>
  );
}

function NewCaseDialog() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [summary, setSummary] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .insert({ title: title.trim(), location: location.trim(), summary: summary.trim() })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: casesQuery.queryKey });
      setOpen(false);
      setTitle("");
      setLocation("");
      setSummary("");
      toast.success(`Case file ${created.code} created`);
      void navigate({ to: "/cases/$caseId", params: { caseId: created.id } });
    },
    onError: (e) => toast.error(messageOf(e)),
  });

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
            create.mutate();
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
            <Button type="submit" disabled={create.isPending}>
              Create case file
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
