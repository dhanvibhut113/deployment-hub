import type { Tables } from "@/integrations/supabase/types";

export type CaseRow = Tables<"cases">;
export type EvidenceRow = Tables<"evidence">;
export type TimelineRow = Tables<"timeline_events">;
export type FlagRow = Tables<"flags">;
export type DecisionRow = Tables<"decisions">;
export type FootageRow = Tables<"footage_requests">;
export type LogRow = Tables<"access_log">;
export type MemberRow = Tables<"case_members">;
export type ProfileRow = Tables<"profiles">;

export const EVIDENCE_KINDS = [
  { value: "document", label: "Document" },
  { value: "image", label: "Image" },
  { value: "recording", label: "Recording" },
  { value: "footage", label: "Camera footage" },
  { value: "record", label: "Database record" },
  { value: "report", label: "Context report" },
] as const;

export const RELIABILITY = [
  { value: "verified", label: "Verified source" },
  { value: "unverified", label: "Not yet verified" },
  { value: "reported", label: "Reported, unconfirmed" },
] as const;

export const CASE_STATUSES = [
  { value: "open", label: "Open" },
  { value: "pending", label: "Pending" },
  { value: "solved", label: "Solved" },
] as const;
