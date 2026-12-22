import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search as SearchIcon } from "lucide-react";

import { PageHeader } from "@/components/app-shell";
import { ReliabilityPill } from "@/components/status";
import { Input } from "@/components/ui/input";
import { allEvidenceQuery, casesQuery } from "@/lib/data";
import { formatWhen } from "@/lib/format";
import { searchEvidence } from "@/lib/search";

export const Route = createFileRoute("/_authenticated/search")({
  validateSearch: (search): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q ? { q } : {};
  },
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(allEvidenceQuery), context.queryClient.ensureQueryData(casesQuery)]),
  head: () => ({
    meta: [
      { title: "Search evidence — The Stark Files" },
      { name: "description", content: "Search the evidence in every case file you can access." },
      { property: "og:title", content: "Search evidence — The Stark Files" },
      { property: "og:description", content: "Search the evidence in every case file you can access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: evidence } = useSuspenseQuery(allEvidenceQuery);
  const { data: cases } = useSuspenseQuery(casesQuery);
  const results = searchEvidence(q, evidence);

  return (
    <>
      <PageHeader eyebrow="Across your case files" title="Search evidence">
        Looks through titles, sources, the text of each record and the dates, places and names
        pulled from it, in every case you can access.
      </PageHeader>
      <div className="relative mb-6">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          aria-label="Search evidence"
          placeholder="Search by word, name, place or date"
          className="h-12 pl-10 text-base"
          value={q}
          onChange={(e) => void navigate({ to: ".", search: e.target.value ? { q: e.target.value } : {}, replace: true })}
        />
      </div>
      {q ? (
        <p className="label-mono mb-3 text-muted-foreground" role="status">
          {results.length} {results.length === 1 ? "record" : "records"} found
        </p>
      ) : null}
      <ul className="space-y-3">
        {results.map((e) => {
          const file = cases.find((c) => c.id === e.case_id);
          return (
            <li key={e.id} className="rounded-md border border-border bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <ReliabilityPill value={e.reliability} />
                {file ? (
                  <Link to="/cases/$caseId" params={{ caseId: file.id }} className="label-mono text-primary underline-offset-4 hover:underline">
                    {file.code} — {file.title}
                  </Link>
                ) : null}
              </div>
              <h2 className="mt-2 text-lg font-medium">{e.title}</h2>
              <p className="text-xs text-muted-foreground">
                {e.source} · collected {formatWhen(e.collected_at)}
              </p>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{e.content}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
