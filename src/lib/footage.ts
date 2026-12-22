export interface FootageRequestInput {
  caseId: string;
  camera: string;
  from: string;
  to: string;
  authorizationRef: string;
}

/**
 * Footage may only be requested for a named case, a specific camera, a bounded
 * time period, and with a legal authorization reference. Returns the problems found.
 */
export function validateFootageRequest(input: FootageRequestInput): string[] {
  const problems: string[] = [];
  if (!input.caseId) problems.push("Choose the case this footage is for.");
  if (!input.camera) problems.push("Name the specific camera.");
  if (!input.from || !input.to) problems.push("Give a start and an end time.");
  else if (input.to <= input.from) problems.push("The end time must be after the start time.");
  if (!input.authorizationRef.trim()) problems.push("Add the legal authorization reference.");
  return problems;
}
