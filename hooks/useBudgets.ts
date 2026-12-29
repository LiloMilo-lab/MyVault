"use client";
import type { Budget } from "@/types/budget";
import { createCollection, isRecord, isFiniteNumber } from "@/lib/sharedCollection";
function validBudget(row: unknown): row is Budget {
  return isRecord(row) && isFiniteNumber(row.id) && typeof row.category === "string" && isFiniteNumber(row.limit);
}
const useBudgetCollection = createCollection<Budget>("budgets", [], validBudget);
export function useBudgets() {
  const { items: budgets, setItems: setBudgets, mounted } = useBudgetCollection();
  return { budgets, setBudgets, mounted };
}
