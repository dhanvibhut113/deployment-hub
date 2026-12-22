import { createFileRoute, Link } from "@tanstack/react-router";
import { Search as SearchIcon } from "lucide-react";

import { PageHeader } from "@/components/app-shell";
import { ReliabilityPill } from "@/components/status";
import { Input } from "@/components/ui/input";
import { useCaseStore } from "@/lib/case-store";
import { formatWhen } from "@/lib/format";
import { searchEvidence } from "@/lib/search";

const description =
  "Search documents, images, recordings, footage and records across every case file you can access.";

export const Route = createFileRoute("/search")({
  validateSearch: (search): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q ? { q } : {};
  },
  head: () => ({
    meta: [
      { title: "Search evidence — The Stark Files" },
      { name: "description", content: description },
      { property: "og:title", content: "Search evidence — The Stark Files" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { evidence, cases } = useCaseStore();
  const results = searchEvidence(q, evidence);

  return (
    <>
      <PageHeader eyebrow="Across all case files" title="Search evidence">
        Looks through titles, sources, excerpts and the dates, places and names pulled from each
        record. Try “gate”, “van” or “pass 0-4471”.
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
          const file = cases.find((c) => c.id === e.caseId);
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
                {e.source} · collected {formatWhen(e.collected)}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{e.excerpt}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
