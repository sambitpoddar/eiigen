import { MIN_RESOLVED_FOR_BADGE } from "./constants";

/**
 * Reputation math.
 *
 * - Accuracy is the share of resolved claims that resolved in the author's
 *   stated direction. Predictions/recommendations resolve True/False; for
 *   commitments, "True" means kept the commitment.
 * - We use a Wilson score lower bound at 80% confidence so users with small
 *   sample sizes are not unfairly inflated. Authors below 5 resolved claims
 *   are shown as "Calibrating".
 * - Streak counts consecutive resolved-correct claims (chronologically by
 *   resolution time). A wrong verdict resets the streak.
 */

export function accuracy(correct: number, resolved: number): number {
  if (resolved <= 0) return 0;
  return Math.max(0, Math.min(1, correct / resolved));
}

export function wilsonLowerBound(correct: number, resolved: number, z = 1.282): number {
  if (resolved <= 0) return 0;
  const p = correct / resolved;
  const denom = 1 + (z * z) / resolved;
  const center = p + (z * z) / (2 * resolved);
  const margin = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * resolved)) / resolved);
  return Math.max(0, Math.min(1, (center - margin) / denom));
}

export type CalibrationTier = "calibrating" | "bronze" | "silver" | "gold";

export function calibrationTier(resolved: number): CalibrationTier {
  if (resolved >= MIN_RESOLVED_FOR_BADGE.gold) return "gold";
  if (resolved >= MIN_RESOLVED_FOR_BADGE.silver) return "silver";
  if (resolved >= MIN_RESOLVED_FOR_BADGE.bronze) return "bronze";
  return "calibrating";
}

export function tierLabel(t: CalibrationTier): string {
  switch (t) {
    case "calibrating":
      return "Building a record · unlocks at 10 resolved";
    case "bronze":
      return "Bronze · 10+ resolved";
    case "silver":
      return "Silver · 50+ resolved";
    case "gold":
      return "Gold · 200+ resolved";
  }
}

export function formatAccuracy(correct: number, resolved: number): string {
  if (resolved === 0) return "—";
  const a = accuracy(correct, resolved);
  return `${Math.round(a * 100)}%`;
}

export function reputationScore(correct: number, resolved: number): number {
  // 0..100 score using wilson lower bound, scaled.
  return Math.round(wilsonLowerBound(correct, resolved) * 100);
}
