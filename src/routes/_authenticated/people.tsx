import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { toast } from "sonner";

import { PageHeader } from "@/components/app-shell";
import { Pill } from "@/components/status";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { meQuery, messageOf, peopleQuery } from "@/lib/data";
import { formatWhen } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/people")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (!me?.isSenior) throw redirect({ to: "/cases" });
    return context.queryClient.ensureQueryData(peopleQuery);
  },
  head: () => ({
    meta: [
      { title: "People — The Stark Files" },
      { name: "description", content: "Approve investigator accounts and manage who has access." },
      { property: "og:title", content: "People — The Stark Files" },
      { property: "og:description", content: "Approve investigator accounts and manage who has access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PeoplePage,
});

type Change = { userId: string; role: "investigator" | "senior_official" } | { userId: string; role: null };

function PeoplePage() {
  const queryClient = useQueryClient();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: people } = useSuspenseQuery(peopleQuery);

  const change = useMutation({
    mutationFn: async (input: Change) => {
      const result = input.role
        ? await supabase.from("user_roles").insert({ user_id: input.userId, role: input.role })
        : await supabase.from("user_roles").delete().eq("user_id", input.userId);
      if (result.error) throw new Error(result.error.message);
    },
    onSuccess: (_, input) => {
      void queryClient.invalidateQueries({ queryKey: peopleQuery.queryKey });
      toast.success(input.role ? "Access granted" : "Access removed");
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  const waiting = people.filter((p) => !p.isApproved);
  const approved = people.filter((p) => p.isApproved);

  return (
    <>
      <PageHeader eyebrow="Senior officials only" title="People">
        New accounts have no access until you approve them here. Once approved, add an
        investigator to a case from that case's Team tab.
      </PageHeader>

      <section aria-labelledby="waiting-heading" className="mb-10">
        <h2 id="waiting-heading" className="label-mono mb-3 text-muted-foreground">
          Waiting for approval ({waiting.length})
        </h2>
        {waiting.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Nobody is waiting.
          </p>
        ) : (
          <ul className="space-y-3">
            {waiting.map((p) => (
              <li key={p.id} className="grid gap-3 rounded-md border border-warning/40 bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.displayName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {p.email} · signed up {formatWhen(p.created_at)}
                  </p>
                </div>
                <Button size="sm" disabled={change.isPending} onClick={() => change.mutate({ userId: p.id, role: "investigator" })}>
                  Approve as investigator
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="approved-heading">
        <h2 id="approved-heading" className="label-mono mb-3 text-muted-foreground">
          Approved ({approved.length})
        </h2>
        <ul className="divide-y divide-border rounded-md border border-border bg-card">
          {approved.map((p) => (
            <li key={p.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  <span className="truncate">{p.displayName}</span>
                  <Pill tone={p.isSenior ? "warning" : "muted"}>{p.isSenior ? "Senior official" : "Investigator"}</Pill>
                </p>
                <p className="truncate text-xs text-muted-foreground">{p.email}</p>
              </div>
              {p.id === me?.id ? (
                <span className="text-xs text-muted-foreground">You</span>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {!p.isSenior ? (
                    <Button size="sm" variant="outline" disabled={change.isPending} onClick={() => change.mutate({ userId: p.id, role: "senior_official" })}>
                      Make senior official
                    </Button>
                  ) : null}
                  <Button size="sm" variant="outline" disabled={change.isPending} onClick={() => change.mutate({ userId: p.id, role: null })}>
                    Remove access
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
