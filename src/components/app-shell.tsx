import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { FolderOpen, LogOut, ScrollText, Search, Users, Video } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Me } from "@/lib/data";

const linkClass =
  "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
const activeProps = { className: "bg-sidebar-accent text-sidebar-accent-foreground [&_svg]:text-primary" };

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };
}

export function Brand() {
  return (
    <span className="flex items-center gap-3">
      <img src="/favicon.svg" alt="" className="size-8 rounded-md" />
      <span>
        <span className="block font-display text-xl leading-none font-medium">The Stark Files</span>
        <span className="label-mono mt-1 block text-muted-foreground">Investigation workspace</span>
      </span>
    </span>
  );
}

export function AppShell({ me, children }: { me: Me; children: ReactNode }) {
  const signOut = useSignOut();
  return (
    <div className="min-h-screen md:grid md:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="border-b border-sidebar-border bg-sidebar md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-r md:border-b-0">
        <Link to="/cases" className="block px-4 pt-4 pb-3 md:px-5 md:pt-6 md:pb-6">
          <Brand />
        </Link>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
          <Link to="/cases" className={linkClass} activeProps={activeProps}>
            <FolderOpen className="size-4" aria-hidden />
            Case files
          </Link>
          <Link to="/search" className={linkClass} activeProps={activeProps}>
            <Search className="size-4" aria-hidden />
            Search evidence
          </Link>
          <Link to="/footage" className={linkClass} activeProps={activeProps}>
            <Video className="size-4" aria-hidden />
            Camera footage
          </Link>
          <Link to="/activity" className={linkClass} activeProps={activeProps}>
            <ScrollText className="size-4" aria-hidden />
            Access log
          </Link>
          {me.isSenior ? (
            <Link to="/people" className={linkClass} activeProps={activeProps}>
              <Users className="size-4" aria-hidden />
              People
            </Link>
          ) : null}
        </nav>
        <div className="flex items-center justify-between gap-3 border-t border-sidebar-border px-4 py-3 md:mt-auto md:block md:space-y-3 md:p-4">
          <div className="min-w-0 text-sm">
            <span className="label-mono block text-muted-foreground">
              {me.isSenior ? "Senior official" : "Investigator"}
            </span>
            <span className="block truncate">{me.displayName}</span>
          </div>
          <Button variant="outline" size="sm" className="shrink-0 md:w-full" onClick={() => void signOut()}>
            <LogOut aria-hidden />
            Sign out
          </Button>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 md:px-10 md:py-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({ eyebrow, title, children, action }: { eyebrow: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
      <div className="min-w-0 max-w-2xl">
        <p className="label-mono text-primary">{eyebrow}</p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight md:text-4xl">{title}</h1>
        {children ? <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{children}</p>;
}
