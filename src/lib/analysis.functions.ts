import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { askJson, assistantFailure } from "./analysis.server";

type AnalysisResult = { ok: true; added: number } | { ok: false; error: string };

const stringList = { type: "array", items: { type: "string" } };

const extractionSchema = {
  type: "object",
  additionalProperties: false,
  required: ["dates", "places", "names", "events"],
  properties: {
    dates: stringList,
    places: stringList,
    names: stringList,
    events: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["at", "title", "detail"],
        properties: { at: { type: "string" }, title: { type: "string" }, detail: { type: "string" } },
      },
    },
  },
};

const Extraction = z.object({
  dates: z.array(z.string()),
  places: z.array(z.string()),
  names: z.array(z.string()),
  events: z.array(z.object({ at: z.string(), title: z.string(), detail: z.string() })),
});

/** Pulls dates, places, names and dated events out of one evidence record. Results are suggestions to verify. */
export const analyzeEvidence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ evidenceId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<AnalysisResult> => {
    const { data: item, error } = await context.supabase
      .from("evidence")
      .select("id, case_id, kind, title, source, collected_at, content")
      .eq("id", data.evidenceId)
      .maybeSingle();
    if (error || !item) return { ok: false, error: "That record could not be read." };
    if (!item.content.trim()) return { ok: true, added: 0 };

    let parsed: z.infer<typeof Extraction>;
    try {
      parsed = Extraction.parse(
        await askJson(
          "You help investigators organise evidence. From the record, list only details that are stated in its text: dates and times, places, and names of people or identifiers. Then list events that have a stated or clearly implied date and time, each with an ISO 8601 timestamp, a short title and one sentence of detail quoting what the record says. Do not infer guilt, motives or anything the text does not state. If the text gives no usable time for an event, leave it out. Return empty lists when nothing applies.",
          `Type: ${item.kind}\nTitle: ${item.title}\nSource: ${item.source}\nCollected: ${item.collected_at}\n\nText:\n${item.content.slice(0, 20000)}`,
          "evidence_details",
          extractionSchema,
        ),
      );
    } catch (e) {
      return { ok: false, error: assistantFailure(e) };
    }

    const update = await context.supabase
      .from("evidence")
      .update({
        extracted_dates: parsed.dates.slice(0, 20),
        extracted_places: parsed.places.slice(0, 20),
        extracted_names: parsed.names.slice(0, 20),
      })
      .eq("id", item.id);
    if (update.error) return { ok: false, error: "The details could not be saved." };

    const events = parsed.events
      .filter((e) => e.title.trim() && !Number.isNaN(Date.parse(e.at)))
      .slice(0, 15)
      .map((e) => ({
        case_id: item.case_id,
        at: new Date(e.at).toISOString(),
        title: e.title.trim(),
        detail: e.detail.trim(),
        basis: "ai",
        evidence_ids: [item.id],
      }));
    if (events.length > 0) {
      const insert = await context.supabase.from("timeline_events").insert(events);
      if (insert.error) return { ok: false, error: "The suggested events could not be saved." };
    }
    return { ok: true, added: events.length };
  });

const comparisonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["flags"],
  properties: {
    flags: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type", "summary", "evidence_ids"],
        properties: {
          type: { type: "string", enum: ["contradiction", "connection"] },
          summary: { type: "string" },
          evidence_ids: stringList,
        },
      },
    },
  },
};

const Comparison = z.object({
  flags: z.array(
    z.object({ type: z.enum(["contradiction", "connection"]), summary: z.string(), evidence_ids: z.array(z.string()) }),
  ),
});

/** Compares a case's evidence with itself and with solved cases the caller may see, and saves possible flags. */
export const compareCaseEvidence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ caseId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<AnalysisResult> => {
    const columns = "id, case_id, kind, title, source, reliability, collected_at, content";
    const [own, solved, existing] = await Promise.all([
      context.supabase.from("evidence").select(columns).eq("case_id", data.caseId).order("collected_at").limit(60),
      context.supabase.from("cases").select("id, code, title").eq("status", "solved").neq("id", data.caseId).limit(20),
      context.supabase.from("flags").select("summary").eq("case_id", data.caseId).limit(50),
    ]);
    if (own.error || solved.error || existing.error) return { ok: false, error: "The case records could not be read." };
    if (own.data.length < 2 && solved.data.length === 0) {
      return { ok: false, error: "Add at least two records before comparing." };
    }

    const solvedIds = solved.data.map((c) => c.id);
    const other = solvedIds.length
      ? await context.supabase.from("evidence").select(columns).in("case_id", solvedIds).order("collected_at").limit(40)
      : { data: [], error: null };
    if (other.error) return { ok: false, error: "The solved case records could not be read." };

    const all = [...own.data, ...other.data];
    const known = new Set(all.map((e) => e.id));
    const describe = (e: (typeof all)[number]) =>
      `[${e.id}] ${e.kind} "${e.title}" — source: ${e.source} (${e.reliability}), collected ${e.collected_at}\n${e.content.slice(0, 2500)}`;

    let parsed: z.infer<typeof Comparison>;
    try {
      parsed = Comparison.parse(
        await askJson(
          "You help investigators compare evidence. Point out possible contradictions between records of the current case, and possible connections between the current case and records from solved cases or between its own records. Every flag must cite at least two record ids exactly as given in square brackets, and its summary must say in one or two plain sentences what the records state and why they may conflict or connect. Use cautious wording such as 'may' and 'appears'. Never state or imply who is guilty. Do not repeat a flag that is already listed. Return an empty list when nothing stands out.",
          `CURRENT CASE RECORDS\n${own.data.map(describe).join("\n\n")}\n\nSOLVED CASE RECORDS\n${other.data.map(describe).join("\n\n") || "none"}\n\nFLAGS ALREADY RAISED\n${existing.data.map((f) => `- ${f.summary}`).join("\n") || "none"}`,
          "evidence_flags",
          comparisonSchema,
        ),
      );
    } catch (e) {
      return { ok: false, error: assistantFailure(e) };
    }

    const rows = parsed.flags
      .map((f) => ({
        case_id: data.caseId,
        type: f.type,
        summary: f.summary.trim(),
        evidence_ids: f.evidence_ids.filter((id) => known.has(id)),
      }))
      .filter((f) => f.summary && f.evidence_ids.length >= 2)
      .slice(0, 10);
    if (rows.length > 0) {
      const insert = await context.supabase.from("flags").insert(rows);
      if (insert.error) return { ok: false, error: "The flags could not be saved." };
    }
    return { ok: true, added: rows.length };
  });
