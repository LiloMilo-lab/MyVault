"use client";
import { useState } from "react";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/Header";
import { createBackup, restoreBackup, validateBackup } from "@/lib/backup";

export default function SettingsPage() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<ReturnType<typeof validateBackup> | null>(null);
  const [fileName, setFileName] = useState("");
  function download() {
    try {
      const backup = createBackup();
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = `myvault-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Backup download requested. Keep this file private.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Backup failed."); }
  }
  async function selectFile(file?: File) {
    setPending(null); setMessage("");
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error("Backup is too large (maximum 10 MB).");
      const backup = validateBackup(JSON.parse(await file.text()));
      setPending(backup); setFileName(file.name);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Invalid backup."); }
  }
  function restore() {
    if (!pending || !window.confirm("Replace the listed sections with this backup? Export your current data first.")) return;
    try {
      restoreBackup(pending);
      setPending(null);
      window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Restore failed."); }
  }
  return <main className="vault-shell flex min-h-screen bg-neutral-950"><Sidebar/><div className="vault-content flex min-w-0 flex-1 flex-col"><Header/><section className="vault-page flex-1 p-4 text-neutral-100 sm:p-6 lg:p-8">
    <h1 className="text-4xl font-bold">Settings</h1>
    <p className="mt-2 text-neutral-400">Manage your local MyVault data.</p>
    <div className="mt-8 max-w-2xl space-y-6">
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6"><h2 className="text-xl font-semibold">Export backup</h2><p className="my-3 text-neutral-400">Download your financial records as a JSON file. Store it somewhere private.</p><button onClick={download} className="rounded-lg bg-emerald-500 px-4 py-2 text-black">Download backup</button></div>
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6"><h2 className="text-xl font-semibold">Restore backup</h2><p className="my-3 text-neutral-400">Select a MyVault backup. Only the sections present in the file will be replaced. Export your current data first.</p>
      <input type="file" accept=".json,application/json" onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; void selectFile(file); }} className="max-w-full"/>
      {pending && <div className="mt-4 space-y-2"><p>Selected: {fileName}</p>{Object.entries(pending.data).map(([key, rows]) => <p key={key} className="text-sm text-neutral-400">{key}: {rows.length} records</p>)}<button onClick={restore} className="rounded-lg bg-amber-500 px-4 py-2 text-black">Restore selected sections</button></div>}
      </div>
      {message && <p role="status" className="text-amber-300">{message}</p>}
    </div>
  </section></div></main>;
}
