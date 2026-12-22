import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { Empty, PageHeader } from "@/components/app-shell";
import { Pill } from "@/components/status";
import { logQuery } from "@/lib/data";
import { formatWhen } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/activity")({
  loader: ({ context }) => context.queryClient.fetchQuery(logQuery),
  head: () => ({
    meta: [
      { title: "Access log — The Stark Files" },
      { name: "description", content: "Who viewed, added or changed case records, and when." },
      { property: "og:title", content: "Access log — The Stark Files" },
      { property: "og:description", content: "Who viewed, added or changed case records, and when." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ActivityPage,
});

const tone: Record<string, "muted" | "success" | "warning" | "info"> = {
  viewed: "muted",
  added: "success",
  changed: "warning",
  exported: "info",
};

function ActivityPage() {
  const { data: log } = useSuspenseQuery(logQuery);
  return (
    <>
      <PageHeader eyebrow="Accountability" title="Access log">
        Who viewed, added or changed records in your cases. Entries are written automatically and
        cannot be edited or removed from the workspace. Showing the latest 200.
      </PageHeader>
      {log.length === 0 ? <Empty>Nothing has been logged yet.</Empty> : null}
      {log.length > 0 ? (
        <ol className="divide-y divide-border rounded-md border border-border bg-card">
          {log.map((entry) => (
            <li key={entry.id} className="grid gap-x-4 gap-y-1 p-4 sm:grid-cols-[10.5rem_6rem_minmax(0,1fr)] sm:items-center">
              <time className="label-mono text-muted-foreground">{formatWhen(entry.at)}</time>
              <span>
                <Pill tone={tone[entry.action] ?? "muted"}>{entry.action}</Pill>
              </span>
              <span className="min-w-0 text-sm">
                {entry.target}
                <span className="block text-xs text-muted-foreground">{entry.user_name}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </>
  );
}
