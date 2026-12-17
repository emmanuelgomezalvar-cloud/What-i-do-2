import type { Answers } from "@/lib/riasec";

export function shouldWarnGuest(userId: string | undefined, stage: string, _answers: Answers) {
  return !userId && stage === "test";
}

export function readProgressAnswers(value: unknown): Answers {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([key, val]) => /^\d+(?:_\d+)?$/.test(key) && (typeof val === "string" || typeof val === "boolean")));
}
