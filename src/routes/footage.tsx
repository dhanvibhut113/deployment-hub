import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app-shell";
import { FootageStatusPill } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCaseStore } from "@/lib/case-store";
import { validateFootageRequest } from "@/lib/footage";
import { formatWhen } from "@/lib/format";
import { CAMERAS } from "@/lib/sample-data";

const description =
  "Request camera footage for a specific case, camera and time period, with the legal authorization on record.";

export const Route = createFileRoute("/footage")({
  head: () => ({
    meta: [
      { title: "Camera footage — The Stark Files" },
      { name: "description", content: description },
      { property: "og:title", content: "Camera footage — The Stark Files" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FootagePage,
});

function FootagePage() {
  const { cases, footage, addFootageRequest } = useCaseStore();
  const [caseId, setCaseId] = useState("");
  const [camera, setCamera] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [authorizationRef, setAuthorizationRef] = useState("");
  const [problems, setProblems] = useState<string[]>([]);

  return (
    <>
      <PageHeader eyebrow="Approved access only" title="Camera footage">
        Footage is requested for one case, one camera and one time period, with the legal
        authorization on record. What the footage appears to show must be checked by an
        investigator.
      </PageHeader>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <form
          noValidate
          className="space-y-4 self-start rounded-md border border-border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const input = { caseId, camera, from, to, authorizationRef };
            const found = validateFootageRequest(input);
            setProblems(found);
            if (found.length > 0) return;
            addFootageRequest(input);
            setCamera("");
            setFrom("");
            setTo("");
            toast.success("Footage request sent for approval");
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
            <Label htmlFor="f-camera">Camera</Label>
            <Select value={camera} onValueChange={setCamera}>
              <SelectTrigger id="f-camera">
                <SelectValue placeholder="Choose a camera" />
              </SelectTrigger>
              <SelectContent>
                {CAMERAS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
          <Button type="submit" className="w-full">
            Send for approval
          </Button>
        </form>

        <section aria-labelledby="requests-heading" className="min-w-0">
          <h2 id="requests-heading" className="label-mono mb-3 text-muted-foreground">
            Requests ({footage.length})
          </h2>
          <ul className="space-y-3">
            {footage.map((r) => {
              const file = cases.find((c) => c.id === r.caseId);
              return (
                <li key={r.id} className="rounded-md border border-border bg-card p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="label-mono text-muted-foreground">{r.id}</span>
                    <FootageStatusPill status={r.status} />
                  </div>
                  <h3 className="mt-2 font-medium">{r.camera}</h3>
                  <p className="text-sm text-muted-foreground">
                    {formatWhen(r.from)} → {formatWhen(r.to)}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {file ? `${file.code} — ${file.title}` : "Unknown case"} · {r.authorizationRef} · requested by {r.requestedBy}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
