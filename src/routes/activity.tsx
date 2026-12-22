import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/app-shell";
import { Pill } from "@/components/status";
import { useCaseStore } from "@/lib/case-store";
import { formatWhen } from "@/lib/format";
import type { LogAction } from "@/lib/sample-data";

const description = "A record of who viewed, added, changed or exported case records, and when.";

export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [
      { title: "Access log — The Stark Files" },
      { name: "description", content: description },
      { property: "og:title", content: "Access log — The Stark Files" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ActivityPage,
});

const tone: Record<LogAction, "muted" | "success" | "warning" | "info"> = {
  viewed: "muted",
  added: "success",
  changed: "warning",
  exported: "info",
};

function ActivityPage() {
  const { log } = useCaseStore();
  return (
    <>
      <PageHeader eyebrow="Accountability" title="Access log">
        Who viewed, added, changed or exported records. Entries are added automatically and
        cannot be edited from the workspace.
      </PageHeader>
      <ol className="divide-y divide-border rounded-md border border-border bg-card">
        {log.map((entry) => (
          <li key={entry.id} className="grid gap-x-4 gap-y-1 p-4 sm:grid-cols-[10.5rem_6rem_minmax(0,1fr)] sm:items-center">
            <time className="label-mono text-muted-foreground">{formatWhen(entry.at)}</time>
            <span>
              <Pill tone={tone[entry.action]}>{entry.action}</Pill>
            </span>
            <span className="min-w-0 text-sm">
              {entry.target}
              <span className="block text-xs text-muted-foreground">{entry.user}</span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
