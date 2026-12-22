// Fictional sample records for the demo. Nothing here describes real people, places or events.

export type CaseStatus = "open" | "pending" | "solved";
export type Reliability = "verified" | "unverified" | "reported";
export type EvidenceKind = "document" | "image" | "recording" | "footage" | "record" | "report";

export interface CaseFile {
  id: string;
  code: string;
  title: string;
  status: CaseStatus;
  lead: string;
  opened: string;
  location: string;
  summary: string;
}

export interface Evidence {
  id: string;
  caseId: string;
  kind: EvidenceKind;
  title: string;
  source: string;
  collected: string;
  reliability: Reliability;
  excerpt: string;
  extracted: { dates: string[]; places: string[]; names: string[] };
}

export interface TimelineEvent {
  id: string;
  caseId: string;
  at: string;
  title: string;
  detail: string;
  evidenceIds: string[];
  basis: "evidence" | "ai";
}

export type FlagStatus = "needs-review" | "confirmed" | "dismissed";

export interface Flag {
  id: string;
  caseId: string;
  type: "contradiction" | "connection";
  summary: string;
  evidenceIds: string[];
  relatedCaseId?: string;
  status: FlagStatus;
}

export interface Decision {
  id: string;
  caseId: string;
  at: string;
  author: string;
  reviewed: string;
  conclusion: string;
  reasoning: string;
}

export type FootageStatus = "pending" | "approved" | "denied";

export interface FootageRequest {
  id: string;
  caseId: string;
  camera: string;
  from: string;
  to: string;
  authorizationRef: string;
  requestedBy: string;
  status: FootageStatus;
}

export type LogAction = "viewed" | "added" | "changed" | "exported";

export interface LogEntry {
  id: string;
  at: string;
  user: string;
  action: LogAction;
  target: string;
}

export const CURRENT_USER = "Inv. M. Okafor";

export const CAMERAS = [
  "Quay Street — CAM 04 (north gate)",
  "Quay Street — CAM 07 (loading bay)",
  "Marlow Bridge — CAM 12",
  "Tannery Lane — CAM 02",
  "Central Station — CAM 31 (concourse)",
];

export const sampleCases: CaseFile[] = [
  {
    id: "c-2611",
    code: "SF-26-0411",
    title: "Quay Street warehouse break-in",
    status: "open",
    lead: "Inv. M. Okafor",
    opened: "2026-11-04",
    location: "Quay Street, Harrow Bay",
    summary:
      "Forced entry at a bonded warehouse overnight. Forty sealed crates of laboratory equipment reported missing.",
  },
  {
    id: "c-2609",
    code: "SF-26-0388",
    title: "Marlow Bridge hit-and-run",
    status: "open",
    lead: "Inv. L. Brandt",
    opened: "2026-10-19",
    location: "Marlow Bridge, Harrow Bay",
    summary:
      "Cyclist struck by a dark van that left the scene. Two witness accounts differ on the direction of travel.",
  },
  {
    id: "c-2607",
    code: "SF-26-0352",
    title: "Tannery Lane document forgery",
    status: "pending",
    lead: "Inv. S. Imai",
    opened: "2026-09-02",
    location: "Tannery Lane, Harrow Bay",
    summary:
      "Altered customs paperwork found during an audit. Awaiting handwriting comparison before the file moves forward.",
  },
  {
    id: "c-2503",
    code: "SF-25-0127",
    title: "Dockside freight thefts",
    status: "solved",
    lead: "Inv. M. Okafor",
    opened: "2025-03-11",
    location: "East Dock, Harrow Bay",
    summary:
      "Series of three freight thefts using cloned gate passes. Closed after recovery of goods and two convictions.",
  },
];

export const sampleEvidence: Evidence[] = [
  {
    id: "e-101",
    caseId: "c-2611",
    kind: "document",
    title: "Night guard statement",
    source: "Interview, Harrow Bay station — recorded by Inv. Okafor",
    collected: "2026-11-04T09:20",
    reliability: "verified",
    excerpt:
      "I did my round at about 01:30 and the north gate was locked. I heard a diesel engine near the loading bay shortly after two.",
    extracted: {
      dates: ["4 Nov 2026, 01:30", "4 Nov 2026, after 02:00"],
      places: ["North gate", "Loading bay"],
      names: ["R. Vance (guard)"],
    },
  },
  {
    id: "e-102",
    caseId: "c-2611",
    kind: "record",
    title: "Gate access log export",
    source: "Warehouse access system — exported by site manager",
    collected: "2026-11-04T11:05",
    reliability: "verified",
    excerpt:
      "Pass 0-4471 opened north gate at 01:12. Gate closed 01:14. Pass 0-4471 opened loading bay shutter at 01:16.",
    extracted: {
      dates: ["4 Nov 2026, 01:12", "4 Nov 2026, 01:16"],
      places: ["North gate", "Loading bay shutter"],
      names: ["Pass 0-4471"],
    },
  },
  {
    id: "e-103",
    caseId: "c-2611",
    kind: "footage",
    title: "CAM 07 loading bay, 01:00–03:00",
    source: "Approved footage request FR-0031",
    collected: "2026-11-05T14:40",
    reliability: "unverified",
    excerpt:
      "A box van reverses to the shutter at 01:17. Two figures load crates until roughly 01:52. Plate is not readable.",
    extracted: {
      dates: ["4 Nov 2026, 01:17", "4 Nov 2026, 01:52"],
      places: ["Loading bay"],
      names: [],
    },
  },
  {
    id: "e-104",
    caseId: "c-2611",
    kind: "image",
    title: "Photograph of cut padlock",
    source: "Scene photograph — forensic unit",
    collected: "2026-11-04T08:10",
    reliability: "verified",
    excerpt: "Padlock on the side door cut cleanly. Side door is not covered by the access system.",
    extracted: { dates: ["4 Nov 2026"], places: ["Side door"], names: [] },
  },
  {
    id: "e-105",
    caseId: "c-2611",
    kind: "report",
    title: "Regional notice on lab equipment resale",
    source: "Trade bulletin, published 28 Oct 2026",
    collected: "2026-11-06T10:00",
    reliability: "reported",
    excerpt:
      "Bulletin reports a rise in second-hand laboratory equipment offered without paperwork across three ports.",
    extracted: { dates: ["28 Oct 2026"], places: ["Three regional ports"], names: [] },
  },
  {
    id: "e-201",
    caseId: "c-2609",
    kind: "recording",
    title: "Witness call recording A",
    source: "Emergency call centre — released under request 88-1402",
    collected: "2026-10-19T19:02",
    reliability: "verified",
    excerpt: "A dark van hit him and kept going towards the station, it did not even slow down.",
    extracted: {
      dates: ["19 Oct 2026, 18:47"],
      places: ["Marlow Bridge", "Towards Central Station"],
      names: [],
    },
  },
  {
    id: "e-202",
    caseId: "c-2609",
    kind: "document",
    title: "Witness statement B",
    source: "Written statement — taken by Inv. Brandt",
    collected: "2026-10-20T10:30",
    reliability: "unverified",
    excerpt:
      "The van turned left off the bridge, away from the station, towards the river road. It was grey or dark blue.",
    extracted: {
      dates: ["19 Oct 2026, around 18:45"],
      places: ["Marlow Bridge", "River road"],
      names: ["D. Achterberg (witness)"],
    },
  },
  {
    id: "e-203",
    caseId: "c-2609",
    kind: "image",
    title: "Paint transfer on bicycle frame",
    source: "Forensic photograph — lab reference HB-7731",
    collected: "2026-10-21T15:15",
    reliability: "verified",
    excerpt: "Dark blue paint transfer on the rear triangle, 14 cm long.",
    extracted: { dates: ["21 Oct 2026"], places: [], names: [] },
  },
  {
    id: "e-301",
    caseId: "c-2607",
    kind: "document",
    title: "Customs declaration 7714-B",
    source: "Audit file — customs office",
    collected: "2026-09-02T13:00",
    reliability: "verified",
    excerpt: "Declared weight altered from 1,240 kg to 240 kg. Signature block differs from the reference.",
    extracted: { dates: ["14 Aug 2026"], places: ["Tannery Lane depot"], names: ["Signatory unclear"] },
  },
  {
    id: "e-501",
    caseId: "c-2503",
    kind: "record",
    title: "Cloned gate pass analysis",
    source: "Forensic report — closed case file",
    collected: "2025-04-02T12:00",
    reliability: "verified",
    excerpt:
      "Three cloned passes were written from a single stolen staff pass. Entry always happened between 01:00 and 01:30.",
    extracted: {
      dates: ["Mar 2025"],
      places: ["East Dock gate"],
      names: ["Pass series 0-44xx"],
    },
  },
];

export const sampleTimeline: TimelineEvent[] = [
  {
    id: "t-1",
    caseId: "c-2611",
    at: "2026-11-04T01:12",
    title: "North gate opened with pass 0-4471",
    detail: "Access log shows the gate open for two minutes.",
    evidenceIds: ["e-102"],
    basis: "evidence",
  },
  {
    id: "t-2",
    caseId: "c-2611",
    at: "2026-11-04T01:17",
    title: "Box van reverses to loading bay",
    detail: "Located in footage by AI event search. Needs an investigator to confirm what the footage shows.",
    evidenceIds: ["e-103"],
    basis: "ai",
  },
  {
    id: "t-3",
    caseId: "c-2611",
    at: "2026-11-04T01:30",
    title: "Guard reports north gate locked",
    detail: "From the guard's statement about his round.",
    evidenceIds: ["e-101"],
    basis: "evidence",
  },
  {
    id: "t-4",
    caseId: "c-2611",
    at: "2026-11-04T01:52",
    title: "Loading appears to stop",
    detail: "Suggested end of activity in footage. Not yet reviewed by a person.",
    evidenceIds: ["e-103"],
    basis: "ai",
  },
  {
    id: "t-5",
    caseId: "c-2611",
    at: "2026-11-04T02:05",
    title: "Guard hears diesel engine",
    detail: "Guard places the sound shortly after two, near the loading bay.",
    evidenceIds: ["e-101"],
    basis: "evidence",
  },
  {
    id: "t-6",
    caseId: "c-2609",
    at: "2026-10-19T18:47",
    title: "Emergency call received",
    detail: "Caller describes a dark van leaving towards the station.",
    evidenceIds: ["e-201"],
    basis: "evidence",
  },
  {
    id: "t-7",
    caseId: "c-2609",
    at: "2026-10-19T18:45",
    title: "Collision on Marlow Bridge",
    detail: "Time estimated from the second witness statement.",
    evidenceIds: ["e-202"],
    basis: "ai",
  },
];

export const sampleFlags: Flag[] = [
  {
    id: "f-1",
    caseId: "c-2611",
    type: "contradiction",
    summary:
      "The guard says he heard an engine after 02:00, but footage suggests loading ended around 01:52 and the gate log shows entry at 01:12.",
    evidenceIds: ["e-101", "e-102", "e-103"],
    status: "needs-review",
  },
  {
    id: "f-2",
    caseId: "c-2611",
    type: "connection",
    summary:
      "Pass 0-4471 falls in the same number series as the cloned passes in a solved case, and entry happened in the same half-hour window.",
    evidenceIds: ["e-102", "e-501"],
    relatedCaseId: "c-2503",
    status: "needs-review",
  },
  {
    id: "f-3",
    caseId: "c-2609",
    type: "contradiction",
    summary:
      "The two witnesses give opposite directions of travel: towards the station, and away from it along the river road.",
    evidenceIds: ["e-201", "e-202"],
    status: "needs-review",
  },
  {
    id: "f-4",
    caseId: "c-2609",
    type: "connection",
    summary: "Dark blue paint transfer is consistent with the second witness's description of the van colour.",
    evidenceIds: ["e-203", "e-202"],
    status: "confirmed",
  },
];

export const sampleDecisions: Decision[] = [
  {
    id: "d-1",
    caseId: "c-2611",
    at: "2026-11-05T16:10",
    author: "Inv. M. Okafor",
    reviewed: "Gate access log export; photograph of cut padlock",
    conclusion: "Entry was most likely through the north gate with a pass, not the side door.",
    reasoning:
      "The side door padlock was cut but the door frame shows no sign of use, and the access log shows a pass entry four minutes before the van appears.",
  },
  {
    id: "d-2",
    caseId: "c-2609",
    at: "2026-10-22T11:40",
    author: "Inv. L. Brandt",
    reviewed: "Paint transfer photograph; witness statement B",
    conclusion: "Treat the vehicle as dark blue for now.",
    reasoning: "Lab photograph supports statement B on colour. Direction of travel remains unresolved.",
  },
];

export const sampleFootage: FootageRequest[] = [
  {
    id: "FR-0031",
    caseId: "c-2611",
    camera: "Quay Street — CAM 07 (loading bay)",
    from: "2026-11-04T01:00",
    to: "2026-11-04T03:00",
    authorizationRef: "Warrant HB-26-1187",
    requestedBy: "Inv. M. Okafor",
    status: "approved",
  },
  {
    id: "FR-0032",
    caseId: "c-2611",
    camera: "Quay Street — CAM 04 (north gate)",
    from: "2026-11-04T01:00",
    to: "2026-11-04T02:00",
    authorizationRef: "Warrant HB-26-1187",
    requestedBy: "Inv. M. Okafor",
    status: "pending",
  },
  {
    id: "FR-0029",
    caseId: "c-2609",
    camera: "Central Station — CAM 31 (concourse)",
    from: "2026-10-19T12:00",
    to: "2026-10-20T12:00",
    authorizationRef: "Request 88-1410",
    requestedBy: "Inv. L. Brandt",
    status: "denied",
  },
];

export const sampleLog: LogEntry[] = [
  { id: "l-6", at: "2026-11-06T10:02", user: "Inv. M. Okafor", action: "added", target: "Evidence: Regional notice on lab equipment resale (SF-26-0411)" },
  { id: "l-5", at: "2026-11-05T16:10", user: "Inv. M. Okafor", action: "added", target: "Decision on SF-26-0411" },
  { id: "l-4", at: "2026-11-05T14:41", user: "Inv. M. Okafor", action: "viewed", target: "Footage FR-0031, CAM 07 loading bay" },
  { id: "l-3", at: "2026-11-05T09:15", user: "Supervisor A. Reyes", action: "changed", target: "Footage request FR-0031 set to approved" },
  { id: "l-2", at: "2026-10-22T11:40", user: "Inv. L. Brandt", action: "added", target: "Decision on SF-26-0388" },
  { id: "l-1", at: "2026-10-21T17:30", user: "Inv. L. Brandt", action: "exported", target: "Evidence summary for SF-26-0388 (PDF)" },
];
