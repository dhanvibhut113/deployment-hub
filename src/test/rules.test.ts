import { describe, expect, it } from "vitest";

import { validateFootageRequest } from "@/lib/footage";
import { sampleEvidence } from "@/lib/sample-data";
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

describe("evidence search", () => {
  it("finds records by a detail pulled from them, across cases", () => {
    const ids = searchEvidence("pass 0-44", sampleEvidence).map((e) => e.id);
    expect(ids).toEqual(["e-102", "e-501"]);
  });

  it("returns nothing for an empty query", () => {
    expect(searchEvidence("   ", sampleEvidence)).toEqual([]);
  });
});
