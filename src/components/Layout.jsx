import { Link, useLocation } from "wouter";
import { LayoutDashboard, Receipt, PlusCircle, Upload, Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/utils.jsx";

const nav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/expenses/new", label: "New Expense", icon: PlusCircle },
  { href: "/import", label: "Import", icon: Upload },
];

export default function Layout({ children }) {
  const [loc] = useLocation();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className={cn("fixed inset-y-0 left-0 z-50 w-60 flex flex-col bg-slate-900 transition-transform duration-200", open ? "translate-x-0" : "-translate-x-full md:translate-x-0")}>
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-white/10">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-blue-500 text-white font-bold text-sm">E</div>
          <div>
            <div className="text-sm font-semibold text-white tracking-tight">ExpenseTrack</div>
            <div className="text-[10px] text-slate-400 uppercase tracking-widest">Accounting</div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {nav.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? loc === "/" : loc.startsWith(href);
            return (
              <Link key={href} href={href} onClick={() => setOpen(false)}
                className={cn("flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-all", active ? "bg-white/15 text-white" : "text-slate-300 hover:bg-white/10 hover:text-white")}>
                <Icon className="h-4 w-4 flex-shrink-0" />{label}
              </Link>
            );
          })}
        </nav>
        <div className="px-5 py-4 border-t border-white/10 text-[10px] text-slate-500 uppercase tracking-widest">v1.0.0</div>
      </aside>
      {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <div className="flex-1 flex flex-col md:ml-60">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 md:px-6">
          <button className="md:hidden p-1 rounded hover:bg-slate-100" onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex-1" />
          <div className="text-xs text-slate-400 font-mono">{new Date().toLocaleDateString("en-CA")}</div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
