// Only MyVault-owned keys. Never clear unrelated browser storage.
export const DATA_KEYS = ["assets", "transactions", "accounts", "budgets", "goals", "portfolio-history", "portfolioHistory"] as const;
type DataKey = typeof DATA_KEYS[number];
type Backup = { app: "MyVault"; version: 1; exportedAt: string; data: Partial<Record<DataKey, unknown[]>> };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
function validRow(key: DataKey, row: unknown): boolean {
  if (!record(row)) return false;
  if (key === "portfolio-history" || key === "portfolioHistory")
    return typeof row.date === "string" && finite(row.value);
  if (!(finite(row.id) || typeof row.id === "string")) return false;
  switch (key) {
    case "assets": return typeof row.name === "string" && finite(row.value);
    case "transactions": return finite(row.amount) && typeof row.date === "string" && typeof row.category === "string" && (row.type === "Income" || row.type === "Expense" || row.type === "Opening" || row.type === "Investment");
    case "accounts": return typeof row.name === "string" && finite(row.balance);
    case "budgets": return typeof row.category === "string" && finite(row.limit);
    case "goals": return typeof row.name === "string" && finite(row.targetAmount) && finite(row.currentAmount);
  }
  return false;
}
export function validateBackup(input: unknown): Backup {
  if (!record(input) || input.app !== "MyVault" || input.version !== 1 || typeof input.exportedAt !== "string" || !record(input.data)) throw new Error("Not a supported MyVault backup.");
  const data: Backup["data"] = {};
  for (const [key, value] of Object.entries(input.data)) {
    if (!DATA_KEYS.includes(key as DataKey)) throw new Error(`Unknown backup section: ${key}`);
    if (!Array.isArray(value) || !value.every(row => validRow(key as DataKey, row))) throw new Error(`Invalid records in ${key}.`);
    data[key as DataKey] = value;
  }
  if (!Object.keys(data).length) throw new Error("Backup contains no data sections.");
  return { app: "MyVault", version: 1, exportedAt: input.exportedAt, data };
}
export function createBackup(): Backup {
  const data: Backup["data"] = {};
  for (const key of DATA_KEYS) {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const value: unknown = JSON.parse(raw);
      if (!Array.isArray(value)) throw new Error(`Cannot back up ${key}: invalid data.`);
      data[key] = value;
    }
  }
  return validateBackup({ app: "MyVault", version: 1, exportedAt: new Date().toISOString(), data });
}
// Call only after explicit confirmation. Preserve absent sections and roll back on write failure.
export function restoreBackup(input: unknown): void {
  const backup = validateBackup(input);
  const previous = new Map<string, string | null>();
  try {
    for (const key of DATA_KEYS) {
      if (backup.data[key] === undefined) continue;
      previous.set(key, localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify(backup.data[key]));
    }
  } catch (error) {
    let rollbackFailed = false;
    for (const [key, value] of previous) {
      try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); }
      catch { rollbackFailed = true; }
    }
    if (rollbackFailed) throw new Error("Restore and rollback failed. Keep your backup file and do not edit data.");
    throw error;
  }
}
