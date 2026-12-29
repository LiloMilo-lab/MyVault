"use client";
import { createCollection, isRecord, isFiniteNumber } from "@/lib/sharedCollection";

export type Asset = {
  id: number;
  name: string;
  type: string;
  value: number;
  notes?: string;
};
function validAsset(row: unknown): row is Asset {
  return isRecord(row) && isFiniteNumber(row.id) && typeof row.name === "string" &&
    typeof row.type === "string" && isFiniteNumber(row.value) &&
    (row.notes === undefined || typeof row.notes === "string");
}
const useAssetCollection = createCollection<Asset>("assets", [
  { id: 1, name: "Gold", type: "Gold", value: 250000 },
], validAsset);

export function useAssets() {
  const { items: assets, setItems: setAssets, mounted } = useAssetCollection();
  const totalAssetValue = assets.reduce((sum, asset) => sum + asset.value, 0);
  return { assets, setAssets, totalAssetValue, mounted };
}
