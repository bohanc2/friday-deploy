import { ArchitectureGrade, ArchitectureGradeReport, GameState } from '../types/game';

/**
 * Standard FinOps par budget per stage:
 * Stage 1 = 18, +2 per stage, capped at 48 (Stage 16).
 */
export function getParBudget(stage: number): number {
  const clamped = Math.max(1, Math.floor(stage));
  return Math.min(48, 18 + (clamped - 1) * 2);
}

/**
 * Evaluates S / A / B architecture quality grade for a completed match:
 * - Availability (0..40): (sla / 50) * 40
 * - FinOps Cost Control (0..35): max(0, 35 - max(0, spent - parBudget) * 2)
 * - Architecture Completeness (0..25): >=3 chain => 25, 2 chain => 15, else 0
 * Grade thresholds: >=85 S, >=65 A, else B.
 */
export function evaluateArchitectureGrade(
  state: Pick<GameState, 'stage' | 'sla' | 'matchStats'>
): ArchitectureGradeReport {
  const parBudget = getParBudget(state.stage);
  const totalBudgetSpent = Math.max(0, state.matchStats.totalBudgetSpent);
  const maxChainLength = Math.max(
    state.matchStats.maxChainLength ?? 0,
    state.matchStats.bestChainNames.length
  );

  const clampedSla = Math.min(50, Math.max(0, state.sla));
  const availabilityScore = Math.round((clampedSla / 50) * 40);
  const finOpsScore = Math.max(
    0,
    35 - Math.max(0, totalBudgetSpent - parBudget) * 2
  );
  const archScore =
    maxChainLength >= 3 ? 25 : maxChainLength === 2 ? 15 : 0;

  const totalScore = Math.min(100, availabilityScore + finOpsScore + archScore);
  const grade: ArchitectureGrade =
    totalScore >= 85 ? 'S' : totalScore >= 65 ? 'A' : 'B';

  return {
    grade,
    totalScore,
    availabilityScore,
    finOpsScore,
    archScore,
    parBudget,
    totalBudgetSpent,
    maxChainLength,
  };
}
