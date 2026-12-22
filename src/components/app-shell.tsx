import { Link } from "@tanstack/react-router";
import { FolderOpen, ScrollText, Search, Video } from "lucide-react";
import type { ReactNode } from "react";

import { CURRENT_USER } from "@/lib/sample-data";

const nav = [
  { to: "/", label: "Case files", icon: FolderOpen },
  { to: "/search", label: "Search evidence", icon: Search },
  { to: "/footage", label: "Camera footage", icon: Video },
  { to: "/activity", label: "Access log", icon: ScrollText },
] as const;

const linkClass =
  "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
const activeClass = "bg-sidebar-accent text-sidebar-accent-foreground [&_svg]:text-primary";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="border-b border-sidebar-border bg-sidebar md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-r md:border-b-0">
        <Link to="/" className="flex items-center gap-3 px-4 pt-4 pb-3 md:px-5 md:pt-6 md:pb-6">
          <img src="/favicon.svg" alt="" className="size-8 rounded-md" />
          <span>
            <span className="block font-display text-xl leading-none font-medium">The Stark Files</span>
            <span className="label-mono mt-1 block text-muted-foreground">Investigation workspace</span>
          </span>
        </Link>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={linkClass} activeProps={{ className: activeClass }} activeOptions={{ exact: true, includeSearch: false }}>
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden space-y-3 p-4 md:block">
          <p className="rounded-md border border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
            Demo with fictional sample records. Changes last until you reload the page.
          </p>
          <div className="text-sm">
            <span className="label-mono block text-muted-foreground">Signed in as</span>
            {CURRENT_USER}
          </div>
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
