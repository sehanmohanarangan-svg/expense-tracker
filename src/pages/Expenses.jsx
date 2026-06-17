import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useExpenses, useDeleteExpense, useApproveExpense, useProcessExpense } from "../api.jsx";
import { PlusCircle, Trash2, CheckCircle, CreditCard, Search, Filter, ExternalLink } from "lucide-react";
import { Button, Input, Skeleton, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui.jsx";
import { toast } from "../hooks/useToast.jsx";
import { cn } from "../lib/utils.jsx";
import { sendApprovalEmail } from "../lib/emailjs.jsx";

function StatusBadge({ status }) {
  const map = { paid: "bg-emerald-50 text-emerald-700 border-emerald-200", pending: "bg-amber-50 text-amber-700 border-amber-200", rejected: "bg-red-50 text-red-700 border-red-200" };
  return <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border capitalize", map[status] ?? "bg-slate-100 text-slate-600 border-slate-200")}>{status}</span>;
}

export default function Expenses() {
  const [, setLoc] = useLocation();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [approveDialog, setApproveDialog] = useState(null);
  const [approverName, setApproverName] = useState("");

  const { data: expenses, isLoading } = useExpenses(statusFilter ? { status: statusFilter } : {});
  const del = useDeleteExpense();
  const approve = useApproveExpense();
  const process = useProcessExpense();

  const filtered = expenses?.filter((e) => !search || e.employeeName.toLowerCase().includes(search.toLowerCase()) || e.expenseName.toLowerCase().includes(search.toLowerCase()) || e.expenseType.toLowerCase().includes(search.toLowerCase())) ?? [];

  function handleDelete(id) {
    del.mutate(id, { onSuccess: () => toast({ title: "Expense deleted" }), onError: () => toast({ title: "Failed to delete", variant: "destructive" }) });
  }
  function handleProcess(id) {
    process.mutate({ id, processed: "paid", processedDate: new Date().toISOString().split("T")[0] }, { onSuccess: () => toast({ title: "Marked as paid" }), onError: () => toast({ title: "Failed to update", variant: "destructive" }) });
  }
  async function handleApprove() {
    if (!approveDialog || !approverName.trim()) return;
    approve.mutate({ id: approveDialog.id, approvedBy: approverName }, {
      onSuccess: async (expense) => {
        toast({ title: `Approved by ${approverName}` });
        try { await sendApprovalEmail(expense, approverName); } catch {}
        setApproveDialog(null); setApproverName("");
      },
      onError: () => toast({ title: "Failed to approve", variant: "destructive" }),
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Expenses</h1>
          <p className="text-sm text-slate-500 mt-0.5">{filtered.length} {filtered.length === 1 ? "entry" : "entries"}</p>
        </div>
        <Link href="/expenses/new"><Button size="sm" className="gap-1.5"><PlusCircle className="h-4 w-4" />New Expense</Button></Link>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input className="pl-8 h-9 text-sm" placeholder="Search employee, expense…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          {["", "pending", "paid", "rejected"].map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)} className={cn("px-3 py-1.5 rounded text-xs font-medium border transition-all", statusFilter === s ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-300 text-slate-600 hover:border-slate-500")}>
              {s || "All"}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-white border border-slate-200 rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 bg-slate-50">
              {["Timestamp","Employee","Email","Type","Expense Name","Date","Total","Receipt","Client","Approved By","Status","Processed Date","Actions"].map((h) => (
                <th key={h} className="text-left px-3 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? Array.from({ length: 5 }).map((_, i) => <tr key={i}><td colSpan={13} className="px-3 py-3"><Skeleton className="h-4 w-full" /></td></tr>)
                : !filtered.length ? <tr><td colSpan={13} className="px-3 py-10 text-center text-sm text-slate-400">No expenses found</td></tr>
                : filtered.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-3 py-2.5 text-xs text-slate-400 tabular-nums whitespace-nowrap">{e.timestamp?.split("T")[0]}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-900 whitespace-nowrap"><Link href={`/expenses/${e.id}`} className="hover:underline">{e.employeeName}</Link></td>
                    <td className="px-3 py-2.5 text-slate-400 text-xs max-w-[140px] truncate">{e.emailAddress}</td>
                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{e.expenseType}</td>
                    <td className="px-3 py-2.5 text-slate-900 max-w-[160px] truncate">{e.expenseName}</td>
                    <td className="px-3 py-2.5 text-slate-500 tabular-nums whitespace-nowrap">{e.date}</td>
                    <td className="px-3 py-2.5 font-semibold tabular-nums whitespace-nowrap">${Number(e.total).toFixed(2)}</td>
                    <td className="px-3 py-2.5">{e.receiptUrl ? <a href={e.receiptUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">View <ExternalLink className="h-3 w-3" /></a> : <span className="text-slate-300">—</span>}</td>
                    <td className="px-3 py-2.5 text-slate-400 text-xs max-w-[120px] truncate">{e.clientName ?? "In-house"}</td>
                    <td className="px-3 py-2.5 text-slate-400 text-xs whitespace-nowrap">{e.approvedBy ?? <span className="text-slate-200">—</span>}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap"><StatusBadge status={e.processed} /></td>
                    <td className="px-3 py-2.5 text-slate-400 tabular-nums text-xs whitespace-nowrap">{e.processedDate ?? "—"}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        {!e.approvedBy && <button onClick={() => setApproveDialog({ id: e.id, name: e.employeeName })} title="Approve" className="p-1.5 rounded text-emerald-600 hover:bg-emerald-50 transition-colors"><CheckCircle className="h-3.5 w-3.5" /></button>}
                        {e.processed !== "paid" && <button onClick={() => handleProcess(e.id)} title="Mark paid" className="p-1.5 rounded text-blue-600 hover:bg-blue-50 transition-colors"><CreditCard className="h-3.5 w-3.5" /></button>}
                        <button onClick={() => handleDelete(e.id)} title="Delete" className="p-1.5 rounded text-red-500 hover:bg-red-50 transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
      <Dialog open={!!approveDialog} onOpenChange={() => { setApproveDialog(null); setApproverName(""); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Approve Expense</DialogTitle></DialogHeader>
          <p className="text-sm text-slate-500 mb-4">Approving expense for <span className="font-medium text-slate-900">{approveDialog?.name}</span>. An email will be sent to the employee.</p>
          <label className="text-sm font-medium text-slate-700 block mb-1.5">Approved by</label>
          <Input placeholder="Enter your name" value={approverName} onChange={(e) => setApproverName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleApprove()} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog(null)}>Cancel</Button>
            <Button onClick={handleApprove} disabled={!approverName.trim() || approve.isPending}>{approve.isPending ? "Approving…" : "Approve"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
