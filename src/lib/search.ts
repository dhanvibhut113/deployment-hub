import type { Evidence } from "./sample-data";

/** Finds evidence whose title, source, excerpt or extracted details contain every word of the query. */
export function searchEvidence(query: string, evidence: Evidence[]): Evidence[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return evidence.filter((e) => {
    const haystack = [
      e.title,
      e.source,
      e.excerpt,
      ...e.extracted.dates,
      ...e.extracted.places,
      ...e.extracted.names,
    ]
      .join(" ")
      .toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}
