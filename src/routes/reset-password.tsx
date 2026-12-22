import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Brand } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — The Stark Files" },
      { name: "description", content: "Set a new password for your Stark Files account." },
      { property: "og:title", content: "Choose a new password — The Stark Files" },
      { property: "og:description", content: "Set a new password for your Stark Files account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // The emailed link carries type=recovery; the form opens only for such a link.
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 inline-block">
          <Brand />
        </Link>
        <div className="rounded-md border border-border bg-card p-6">
          <h1 className="font-display text-2xl font-medium">Choose a new password</h1>
          {ready ? (
            <form
              className="mt-5 space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const { error: err } = await supabase.auth.updateUser({ password });
                setBusy(false);
                if (err) setError(err.message);
                else void navigate({ to: "/cases", replace: true });
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="r-password">New password</Label>
                <Input id="r-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              {error ? <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}
              <Button type="submit" className="w-full" disabled={busy}>
                Save password
              </Button>
            </form>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Open this page from the link in your password reset email.{" "}
              <Link to="/auth" className="text-primary underline-offset-4 hover:underline">
                Back to sign in
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
