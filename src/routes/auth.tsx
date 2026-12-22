import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState, type FormEvent } from "react";

import { Brand } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

const description = "Sign in to The Stark Files or request an investigator account.";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — The Stark Files" },
      { name: "description", content: description },
      { property: "og:title", content: "Sign in — The Stark Files" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function GoogleLogo() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style={{ width: 18, height: 18 }}>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [rank, setRank] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/cases", replace: true });
    });
  }, [navigate]);

  const switchTo = (next: Mode) => {
    setMode(next);
    setError("");
    setNotice("");
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    if (mode === "signin") {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) setError(err.message);
      else void navigate({ to: "/cases", replace: true });
    } else if (mode === "signup") {
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: fullName.trim(), rank: rank.trim() },
        },
      });
      if (err) setError(err.message);
      else if (data.session) void navigate({ to: "/cases", replace: true });
      else setNotice("Check your email and open the confirmation link. A senior official then needs to approve your account.");
    } else {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (err) setError(err.message);
      else setNotice("If that address has an account, a link to set a new password is on its way.");
    }
    setBusy(false);
  }

  async function oauth(provider: "google" | "lovable") {
    setError("");
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) {
      setError("Sign-in did not complete. Please try again.");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/cases", replace: true });
  }

  const title = mode === "signin" ? "Sign in" : mode === "signup" ? "Request an account" : "Reset your password";

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 inline-block">
          <Brand />
        </Link>
        <div className="rounded-md border border-border bg-card p-6">
          <h1 className="font-display text-2xl font-medium">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signup"
              ? "New accounts have no access until a senior official approves them."
              : mode === "forgot"
                ? "We will email you a link to choose a new password."
                : "For approved investigators and senior officials."}
          </p>

          <form onSubmit={submit} className="mt-5 space-y-4">
            {mode === "signup" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="a-name">Full name</Label>
                  <Input id="a-name" required autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="a-rank">Rank</Label>
                  <Input id="a-rank" required placeholder="e.g. Inspector" value={rank} onChange={(e) => setRank(e.target.value)} />
                </div>
              </>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="a-email">Email</Label>
              <Input id="a-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {mode !== "forgot" ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="a-password">Password</Label>
                  {mode === "signin" ? (
                    <button type="button" className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => switchTo("forgot")}>
                      Forgot password?
                    </button>
                  ) : null}
                </div>
                <Input
                  id="a-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            ) : null}
            {error ? <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}
            {notice ? <p role="status" className="rounded-md border border-success/40 bg-success/10 p-3 text-sm text-success">{notice}</p> : null}
            <Button type="submit" className="h-10 w-full" disabled={busy}>
              {mode === "signin" ? "Sign in" : mode === "signup" ? "Request account" : "Send reset link"}
            </Button>
          </form>

          {mode !== "forgot" ? (
            <>
              <div className="label-mono my-5 flex items-center gap-3 text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="space-y-2">
                <Button
                  type="button"
                  onClick={() => void oauth("google")}
                  className="h-10 w-full gap-2.5 px-3 font-medium"
                  style={{ backgroundColor: "#131314", border: "1px solid #8E918F", color: "#E3E3E3", fontSize: 14, lineHeight: "20px" }}
                >
                  <GoogleLogo />
                  Continue with Google
                </Button>
                <Button type="button" variant="outline" className="h-10 w-full gap-2.5" onClick={() => void oauth("lovable")}>
                  <LovableMark className="size-[18px]" />
                  Continue with Lovable
                </Button>
              </div>
            </>
          ) : null}
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {mode === "signin" ? (
            <>
              No account yet?{" "}
              <button type="button" className="text-primary underline-offset-4 hover:underline" onClick={() => switchTo("signup")}>
                Request one
              </button>
            </>
          ) : (
            <button type="button" className="text-primary underline-offset-4 hover:underline" onClick={() => switchTo("signin")}>
              Back to sign in
            </button>
          )}
        </p>
      </div>
    </div>
  );
}
