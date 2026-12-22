import { describe, expect, it } from "vitest";

import { validateFootageRequest } from "@/lib/footage";
import { searchEvidence } from "@/lib/search";

const valid = {
  caseId: "c-2611",
  camera: "Quay Street — CAM 04 (north gate)",
  from: "2026-11-04T01:00",
  to: "2026-11-04T02:00",
  authorizationRef: "Warrant HB-26-1187",
};

describe("footage requests", () => {
  it("accepts a request with a case, camera, time period and authorization", () => {
    expect(validateFootageRequest(valid)).toEqual([]);
  });

  it("refuses a request without legal authorization", () => {
    expect(validateFootageRequest({ ...valid, authorizationRef: "  " })).toEqual([
      "Add the legal authorization reference.",
    ]);
  });

  it("refuses a request that names no case or camera", () => {
    expect(validateFootageRequest({ ...valid, caseId: "", camera: "" })).toHaveLength(2);
  });

  it("refuses a time period that ends before it starts", () => {
    expect(validateFootageRequest({ ...valid, to: "2026-11-04T00:30" })).toEqual([
      "The end time must be after the start time.",
    ]);
  });
});

const record = (id: string, title: string, content: string, names: string[] = []) => ({
  id,
  title,
  source: "Test source",
  content,
  extracted_dates: [],
  extracted_places: [],
  extracted_names: names,
});

const evidence = [
  record("a", "Gate access log", "Pass 0-4471 opened north gate at 01:12.", ["Pass 0-4471"]),
  record("b", "Guard statement", "I heard a diesel engine near the loading bay."),
  record("c", "Cloned pass analysis", "Three cloned passes.", ["Pass series 0-44xx"]),
];

describe("evidence search", () => {
  it("finds records by text or by a detail pulled from them", () => {
    expect(searchEvidence("pass 0-44", evidence).map((e) => e.id)).toEqual(["a", "c"]);
  });

  it("needs every word of the query to match", () => {
    expect(searchEvidence("diesel gate", evidence)).toEqual([]);
  });

  it("returns nothing for an empty query", () => {
    expect(searchEvidence("   ", evidence)).toEqual([]);
  });
});
