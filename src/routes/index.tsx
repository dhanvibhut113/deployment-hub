import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FileSearch, ScrollText, ShieldCheck } from "lucide-react";
import { useEffect } from "react";

import { Brand } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const description =
  "An investigation workspace for authorized investigators: organize case files, review evidence and trace every detail to its source.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Stark Files — Investigation and evidence workspace" },
      { name: "description", content: description },
      { property: "og:title", content: "The Stark Files — Investigation and evidence workspace" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const points = [
  {
    icon: FileSearch,
    title: "Evidence in one place",
    text: "Documents, images, recordings and records for each case, searchable and placed on a timeline.",
  },
  {
    icon: ScrollText,
    title: "Every detail keeps its source",
    text: "Each record shows where it came from, when, and how reliable it is. Suggestions from AI are labelled and never treated as proof.",
  },
  {
    icon: ShieldCheck,
    title: "Access by approval",
    text: "Only investigators approved by a senior official can sign in to work, and only on the cases they are assigned to.",
  },
];

function Landing() {
  const navigate = useNavigate();

  // Signed-in people go straight to their workspace.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/cases", replace: true });
    });
  }, [navigate]);

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col px-6 py-8">
      <header className="flex items-center justify-between gap-4">
        <Brand />
        <Button asChild variant="outline">
          <Link to="/auth">Sign in</Link>
        </Button>
      </header>
      <main className="flex flex-1 flex-col justify-center py-16">
        <p className="label-mono text-primary">For authorized investigators</p>
        <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.05] font-medium tracking-tight md:text-6xl">
          Find, organize and review evidence, and show how you got there.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          The Stark Files supports the investigator's work. It does not decide guilt or replace
          professional judgment.
        </p>
        <div className="mt-8">
          <Button asChild size="lg">
            <Link to="/auth">Sign in to the workspace</Link>
          </Button>
        </div>
        <ul className="mt-16 grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-3">
          {points.map(({ icon: Icon, title, text }) => (
            <li key={title} className="bg-card p-5">
              <Icon className="size-5 text-primary" aria-hidden />
              <h2 className="mt-3 font-display text-xl">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
