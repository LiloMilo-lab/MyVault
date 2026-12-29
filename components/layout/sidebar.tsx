"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, Briefcase, ReceiptText, BarChart3, WalletCards, Target, Settings, Menu, X, ShieldCheck } from "lucide-react";

const menuItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Portfolio", href: "/assets", icon: Briefcase },
  { name: "Transactions", href: "/transactions", icon: ReceiptText },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Budgets", href: "/budgets", icon: WalletCards },
  { name: "Goals", href: "/goals", icon: Target },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <aside className="vault-sidebar border-neutral-800 bg-neutral-900 text-white">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-3" aria-label="MyVault home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-neutral-950"><ShieldCheck size={23}/></span>
          <span><span className="block text-xl font-bold leading-tight">MyVault</span><span className="block text-xs text-neutral-400">Personal Finance OS</span></span>
        </Link>
        <button type="button" className="vault-menu-toggle rounded-lg bg-neutral-800 p-2 text-neutral-200" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="vault-navigation" onClick={() => setOpen(!open)}>{open ? <X size={22}/> : <Menu size={22}/>}</button>
      </div>
      <nav id="vault-navigation" aria-label="Main navigation" className={`vault-navigation ${open ? "is-open" : ""}`}>
        {menuItems.map(({name, href, icon: Icon}) => (
          <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={pathname === href ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${pathname === href ? "bg-emerald-500 text-neutral-950" : "text-neutral-300 hover:bg-neutral-800 hover:text-white"}`}>
            <Icon size={20} className="shrink-0"/><span>{name}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
