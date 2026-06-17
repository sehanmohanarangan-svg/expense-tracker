import { Link } from 'wouter';
import { useSummary, usePending } from '../api.jsx';
import {
  DollarSign,
  Clock,
  CheckCircle,
  Receipt,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { Skeleton, Button } from '../components/ui.jsx';
import { cn } from '../lib/utils.jsx';

function StatusBadge({ status }) {
  const map = {
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border capitalize',
        map[status] ?? 'bg-slate-100 text-slate-600 border-slate-200'
      )}
    >
      {status}
    </span>
  );
}

function StatCard({ label, value, sub, icon: Icon, accent }) {
  return (
    <div className="bg-white border border-slate-200 rounded p-5 flex items-start gap-4">
      <div
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded shrink-0',
          accent ?? 'bg-slate-100'
        )}
      >
        <Icon
          className={cn('h-5 w-5', accent ? 'text-white' : 'text-slate-600')}
        />
      </div>
      <div>
        <div className="text-xs text-slate-500 uppercase tracking-widest font-medium">
          {label}
        </div>
        <div className="text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">
          {value}
        </div>
        {sub && <div className="text-xs text-slate-400 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: summary, isLoading: sl } = useSummary();
  const { data: pending, isLoading: pl } = usePending();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Dashboard
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Expense overview and pending approvals
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {sl ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded" />
          ))
        ) : (
          <>
            <StatCard
              label="Total Expenses"
              value={summary?.totalExpenses ?? 0}
              icon={Receipt}
              sub="all time"
            />
            <StatCard
              label="Total Amount"
              value={`$${(summary?.totalAmount ?? 0).toFixed(2)}`}
              icon={DollarSign}
              accent="bg-slate-900"
            />
            <StatCard
              label="Pending"
              value={summary?.pendingCount ?? 0}
              icon={Clock}
              sub="awaiting approval"
            />
            <StatCard
              label="Processed"
              value={summary?.processedCount ?? 0}
              icon={CheckCircle}
              sub="paid"
            />
          </>
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <div className="text-sm font-semibold text-slate-900">
              Pending Approvals
            </div>
            <Link href="/expenses?status=pending">
              <Button variant="ghost" size="sm" className="text-xs h-7 gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {pl ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="px-5 py-3">
                  <Skeleton className="h-5 w-full" />
                </div>
              ))
            ) : !pending?.length ? (
              <div className="px-5 py-8 text-center text-sm text-slate-400">
                No pending expenses
              </div>
            ) : (
              pending.slice(0, 6).map((e) => (
                <Link key={e.id} href={`/expenses/${e.id}`}>
                  <div className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50 cursor-pointer transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {e.employeeName}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {e.expenseName} · {e.expenseType}
                      </div>
                    </div>
                    <div className="text-sm font-semibold tabular-nums text-slate-900 shrink-0">
                      ${Number(e.total).toFixed(2)}
                    </div>
                    <StatusBadge status={e.processed} />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <TrendingUp className="h-4 w-4 text-slate-500" /> By Expense Type
          </div>
          <div className="divide-y divide-slate-100">
            {sl ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="px-5 py-3">
                  <Skeleton className="h-5 w-full" />
                </div>
              ))
            ) : !summary?.byType?.length ? (
              <div className="px-5 py-8 text-center text-sm text-slate-400">
                No data
              </div>
            ) : (
              summary.byType
                .sort((a, b) => b.total - a.total)
                .slice(0, 8)
                .map((item) => (
                  <div
                    key={item.expenseType}
                    className="px-5 py-3 flex items-center gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-slate-900 truncate">
                        {item.expenseType}
                      </div>
                      <div className="text-xs text-slate-400">
                        {item.count} {item.count === 1 ? 'entry' : 'entries'}
                      </div>
                    </div>
                    <div className="text-sm font-semibold tabular-nums text-slate-900 shrink-0">
                      ${item.total.toFixed(2)}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>
      {summary?.recentActivity?.length > 0 && (
        <div className="bg-white border border-slate-200 rounded">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <div className="text-sm font-semibold text-slate-900">
              Recent Activity
            </div>
            <Link href="/expenses">
              <Button variant="ghost" size="sm" className="text-xs h-7 gap-1">
                All expenses <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {['Employee', 'Expense', 'Date', 'Amount', 'Status'].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left px-5 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wide"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.recentActivity.map((e) => (
                  <tr
                    key={e.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {e.employeeName}
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {e.expenseName}
                    </td>
                    <td className="px-5 py-3 text-slate-500 tabular-nums">
                      {e.date}
                    </td>
                    <td className="px-5 py-3 font-semibold tabular-nums">
                      ${Number(e.total).toFixed(2)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={e.processed} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
