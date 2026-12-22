import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Hourglass } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell, Brand, useSignOut } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { meQuery, messageOf, type Me } from "@/lib/data";

// The session lives in the browser, so this subtree renders there only.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: Gate,
});

function Gate() {
  const { data: me } = useSuspenseQuery(meQuery);
  if (!me) return null;
  if (!me.isApproved) return <AwaitingApproval me={me} />;
  return (
    <AppShell me={me}>
      <Outlet />
    </AppShell>
  );
}

function AwaitingApproval({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const signOut = useSignOut();
  const [fullName, setFullName] = useState(me.fullName);
  const [rank, setRank] = useState(me.rank);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName.trim(), rank: rank.trim() })
        .eq("id", me.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
      toast.success("Details saved");
    },
    onError: (e) => toast.error(messageOf(e)),
  });

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <Brand />
        </div>
        <div className="rounded-md border border-border bg-card p-6">
          <Hourglass className="size-6 text-primary" aria-hidden />
          <h1 className="mt-3 font-display text-2xl font-medium">Waiting for approval</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Your account ({me.email}) exists, but a senior official has to approve it before you
            can see any case. Make sure your name and rank are right so they can recognise you.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="p-name">Full name</Label>
              <Input id="p-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-rank">Rank</Label>
              <Input id="p-rank" required value={rank} onChange={(e) => setRank(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={save.isPending}>
                Save details
              </Button>
              <Button type="button" variant="outline" onClick={() => void queryClient.invalidateQueries({ queryKey: meQuery.queryKey })}>
                Check again
              </Button>
              <Button type="button" variant="ghost" onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
