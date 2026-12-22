import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Empty, PageHeader } from "@/components/app-shell";
import { FootageStatusPill } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { casesQuery, footageQuery, logQuery, meQuery, messageOf, statsQuery } from "@/lib/data";
import { validateFootageRequest } from "@/lib/footage";
import { formatWhen } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/footage")({
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(footageQuery), context.queryClient.ensureQueryData(casesQuery)]),
  head: () => ({
    meta: [
      { title: "Camera footage — The Stark Files" },
      { name: "description", content: "Request camera footage for a case, camera and time period, with legal authorization on record." },
      { property: "og:title", content: "Camera footage — The Stark Files" },
      { property: "og:description", content: "Request camera footage for a case, camera and time period, with legal authorization on record." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FootagePage,
});

function FootagePage() {
  const queryClient = useQueryClient();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: cases } = useSuspenseQuery(casesQuery);
  const { data: footage } = useSuspenseQuery(footageQuery);
  const [caseId, setCaseId] = useState("");
  const [camera, setCamera] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [authorizationRef, setAuthorizationRef] = useState("");
  const [problems, setProblems] = useState<string[]>([]);

  const refresh = () => {
    for (const key of [footageQuery.queryKey, statsQuery.queryKey, logQuery.queryKey]) {
      void queryClient.invalidateQueries({ queryKey: key });
    }
  };

  const request = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("footage_requests").insert({
        case_id: caseId,
        camera: camera.trim(),
        from_at: new Date(from).toISOString(),
        to_at: new Date(to).toISOString(),
        authorization_ref: authorizationRef.trim(),
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      refresh();
      setCamera("");
      setFrom("");
      setTo("");
      toast.success("Footage request sent for approval");
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  const decide = useMutation({
    mutationFn: async (input: { id: string; status: "approved" | "denied" }) => {
      const { error } = await supabase.from("footage_requests").update({ status: input.status }).eq("id", input.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: (_, input) => {
      refresh();
      toast.success(`Request ${input.status} and logged`);
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  return (
    <>
      <PageHeader eyebrow="Approved access only" title="Camera footage">
        Footage is requested for one case, one camera and one time period, with the legal
        authorization on record. A senior official approves or denies each request, and what the
        footage appears to show must be checked by an investigator.
      </PageHeader>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <form
          noValidate
          className="space-y-4 self-start rounded-md border border-border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const found = validateFootageRequest({ caseId, camera: camera.trim(), from, to, authorizationRef });
            setProblems(found);
            if (found.length === 0) request.mutate();
          }}
        >
          <h2 className="font-display text-xl">Request footage</h2>
          <div className="space-y-2">
            <Label htmlFor="f-case">Case</Label>
            <Select value={caseId} onValueChange={setCaseId}>
              <SelectTrigger id="f-case">
                <SelectValue placeholder="Choose a case" />
              </SelectTrigger>
              <SelectContent>
                {cases.filter((c) => c.status !== "solved").map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="f-camera">Camera and location</Label>
            <Input id="f-camera" placeholder="e.g. Quay Street, camera 7, loading bay" value={camera} onChange={(e) => setCamera(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="space-y-2">
              <Label htmlFor="f-from">From</Label>
              <Input id="f-from" type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="f-to">To</Label>
              <Input id="f-to" type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="f-auth">Legal authorization reference</Label>
            <Input id="f-auth" placeholder="Warrant or request number" value={authorizationRef} onChange={(e) => setAuthorizationRef(e.target.value)} />
          </div>
          {problems.length > 0 ? (
            <ul role="alert" className="space-y-1 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ) : null}
          <Button type="submit" className="w-full" disabled={request.isPending}>
            Send for approval
          </Button>
        </form>

        <section aria-labelledby="requests-heading" className="min-w-0">
          <h2 id="requests-heading" className="label-mono mb-3 text-muted-foreground">
            Requests ({footage.length})
          </h2>
          {footage.length === 0 ? <Empty>No footage has been requested yet.</Empty> : null}
          <ul className="space-y-3">
            {footage.map((r) => {
              const file = cases.find((c) => c.id === r.case_id);
              return (
                <li key={r.id} className="rounded-md border border-border bg-card p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="label-mono text-muted-foreground">{r.ref}</span>
                    <FootageStatusPill status={r.status} />
                  </div>
                  <h3 className="mt-2 font-medium">{r.camera}</h3>
                  <p className="text-sm text-muted-foreground">
                    {formatWhen(r.from_at)} → {formatWhen(r.to_at)}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {file ? `${file.code} — ${file.title}` : "Case"} · {r.authorization_ref} · requested by {r.user_name}
                    {r.reviewed_by ? ` · decided by ${r.reviewed_by}` : ""}
                  </p>
                  {me?.isSenior && r.status === "pending" ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, status: "approved" })}>
                        Approve
                      </Button>
                      <Button size="sm" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate({ id: r.id, status: "denied" })}>
                        Deny
                      </Button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
