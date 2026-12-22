export interface SearchableEvidence {
  title: string;
  source: string;
  content: string;
  extracted_dates: string[];
  extracted_places: string[];
  extracted_names: string[];
}

/** Finds evidence whose title, source, text or extracted details contain every word of the query. */
export function searchEvidence<T extends SearchableEvidence>(query: string, evidence: T[]): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return evidence.filter((e) => {
    const haystack = [e.title, e.source, e.content, ...e.extracted_dates, ...e.extracted_places, ...e.extracted_names]
      .join(" ")
      .toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}
