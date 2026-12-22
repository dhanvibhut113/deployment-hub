import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { nowStamp } from "./format";
import {
  CURRENT_USER,
  sampleCases,
  sampleDecisions,
  sampleEvidence,
  sampleFlags,
  sampleFootage,
  sampleLog,
  sampleTimeline,
  type CaseFile,
  type Decision,
  type Evidence,
  type Flag,
  type FlagStatus,
  type FootageRequest,
  type LogAction,
  type LogEntry,
  type TimelineEvent,
} from "./sample-data";
import type { FootageRequestInput } from "./footage";

interface CaseStore {
  cases: CaseFile[];
  evidence: Evidence[];
  timeline: TimelineEvent[];
  flags: Flag[];
  decisions: Decision[];
  footage: FootageRequest[];
  log: LogEntry[];
  addCase: (input: { title: string; location: string; summary: string }) => CaseFile;
  addDecision: (input: { caseId: string; reviewed: string; conclusion: string; reasoning: string }) => void;
  setFlagStatus: (flagId: string, status: FlagStatus) => void;
  addFootageRequest: (input: FootageRequestInput) => void;
}

const Ctx = createContext<CaseStore | null>(null);

// Session-only demo state: starts from the sample records and resets on reload.
export function CaseStoreProvider({ children }: { children: ReactNode }) {
  const [cases, setCases] = useState(sampleCases);
  const [flags, setFlags] = useState(sampleFlags);
  const [decisions, setDecisions] = useState(sampleDecisions);
  const [footage, setFootage] = useState(sampleFootage);
  const [log, setLog] = useState(sampleLog);

  const record = useCallback((action: LogAction, target: string) => {
    setLog((prev) => [
      { id: `l-${prev.length + 1}`, at: nowStamp(), user: CURRENT_USER, action, target },
      ...prev,
    ]);
  }, []);

  const value = useMemo<CaseStore>(() => {
    const codeOf = (caseId: string) => cases.find((c) => c.id === caseId)?.code ?? caseId;
    return {
      cases,
      evidence: sampleEvidence,
      timeline: sampleTimeline,
      flags,
      decisions,
      footage,
      log,
      addCase: ({ title, location, summary }) => {
        const n = cases.length + 1;
        const created: CaseFile = {
          id: `c-new-${n}`,
          code: `SF-26-${String(420 + n).padStart(4, "0")}`,
          title,
          location,
          summary,
          status: "open",
          lead: CURRENT_USER,
          opened: nowStamp().slice(0, 10),
        };
        setCases((prev) => [created, ...prev]);
        record("added", `Case file ${created.code}: ${title}`);
        return created;
      },
      addDecision: ({ caseId, reviewed, conclusion, reasoning }) => {
        setDecisions((prev) => [
          { id: `d-${prev.length + 1}`, caseId, at: nowStamp(), author: CURRENT_USER, reviewed, conclusion, reasoning },
          ...prev,
        ]);
        record("added", `Decision on ${codeOf(caseId)}`);
      },
      setFlagStatus: (flagId, status) => {
        const flag = flags.find((f) => f.id === flagId);
        setFlags((prev) => prev.map((f) => (f.id === flagId ? { ...f, status } : f)));
        if (flag) record("changed", `${flag.type === "contradiction" ? "Contradiction" : "Connection"} flag on ${codeOf(flag.caseId)} set to ${status}`);
      },
      addFootageRequest: (input) => {
        const id = `FR-${String(33 + footage.length - sampleFootage.length).padStart(4, "0")}`;
        setFootage((prev) => [
          { id, ...input, authorizationRef: input.authorizationRef.trim(), requestedBy: CURRENT_USER, status: "pending" },
          ...prev,
        ]);
        record("added", `Footage request ${id} for ${codeOf(input.caseId)}`);
      },
    };
  }, [cases, flags, decisions, footage, log, record]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCaseStore(): CaseStore {
  const store = useContext(Ctx);
  if (!store) throw new Error("useCaseStore must be used inside CaseStoreProvider");
  return store;
}
