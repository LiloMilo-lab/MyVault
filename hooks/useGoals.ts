"use client";
import type { Goal } from "@/types/goal";
import { createCollection, isRecord, isFiniteNumber } from "@/lib/sharedCollection";
function validGoal(row: unknown): row is Goal {
  return isRecord(row) && isFiniteNumber(row.id) && typeof row.name === "string" &&
    isFiniteNumber(row.targetAmount) && isFiniteNumber(row.currentAmount);
}
const useGoalCollection = createCollection<Goal>("goals", [], validGoal);
export function useGoals() {
  const { items: goals, setItems: setGoals, mounted } = useGoalCollection();
  return { goals, setGoals, mounted };
}
