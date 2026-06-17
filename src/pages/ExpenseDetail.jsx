import { useState } from 'react';
import { useLocation, useParams } from 'wouter';
import {
  useExpense,
  useDeleteExpense,
  useApproveExpense,
  useProcessExpense,
} from '../api.jsx';
import {
  ArrowLeft,
  Trash2,
  CheckCircle,
  CreditCard,
  ExternalLink,
} from 'lucide-react';
import {
  Button,
  Input,
  Skeleton,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../components/ui.jsx';
import { toast } from '../hooks/useToast.jsx';
import { cn } from '../lib/utils.jsx';
import { sendApprovalEmail } from '../lib/emailjs.jsx';

function StatusBadge({ status }) {
  const map = {
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded text-sm font-medium border capitalize',
        map[status] ?? 'bg-slate-100 text-slate-600 border-slate-200'
      )}
    >
      {status}
    </span>
  );
}
function Field({ label, value }) {
  return (
    <div className="py-3 grid grid-cols-3 gap-4 items-start border-b border-slate-100 last:border-0">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="col-span-2 text-sm text-slate-900">
        {value ?? <span className="text-slate-300">—</span>}
      </dd>
    </div>
  );
}

export default function ExpenseDetail() {
  const { id } = useParams();
  const [, setLoc] = useLocation();
  const [approveDialog, setApproveDialog] = useState(false);
  const [approverName, setApproverName] = useState('');

  const { data: expense, isLoading } = useExpense(Number(id));
  const del = useDeleteExpense();
  const approve = useApproveExpense();
  const process = useProcessExpense();

  function handleDelete() {
    del.mutate(expense.id, {
      onSuccess: () => {
        toast({ title: 'Expense deleted' });
        setLoc('/expenses');
      },
      onError: () =>
        toast({ title: 'Failed to delete', variant: 'destructive' }),
    });
  }
  function handleProcess() {
    process.mutate(
      {
        id: expense.id,
        processed: 'paid',
        processedDate: new Date().toISOString().split('T')[0],
      },
      {
        onSuccess: () => toast({ title: 'Marked as paid' }),
        onError: () =>
          toast({ title: 'Failed to update', variant: 'destructive' }),
      }
    );
  }
  async function handleApprove() {
    if (!approverName.trim()) return;
    approve.mutate(
      { id: expense.id, approvedBy: approverName },
      {
        onSuccess: async (updated) => {
          toast({ title: `Approved by ${approverName}` });
          try {
            await sendApprovalEmail(updated, approverName);
          } catch {}
          setApproveDialog(false);
          setApproverName('');
        },
        onError: () =>
          toast({ title: 'Failed to approve', variant: 'destructive' }),
      }
    );
  }

  if (isLoading)
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-64 w-full rounded" />
      </div>
    );
  if (!expense)
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <p className="text-slate-400">Expense not found.</p>
        <Button className="mt-4" onClick={() => setLoc('/expenses')}>
          Back to expenses
        </Button>
      </div>
    );

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setLoc('/expenses')}
        className="gap-1.5"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {expense.expenseName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {expense.employeeName} · {expense.expenseType}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <StatusBadge status={expense.processed} />
          <div className="text-2xl font-bold tabular-nums text-slate-900">
            ${Number(expense.total).toFixed(2)}
          </div>
        </div>
      </div>
      <div className="bg-white border border-slate-200 rounded p-6">
        <dl>
          <Field label="Timestamp" value={expense.timestamp?.split('T')[0]} />
          <Field label="Employee Name" value={expense.employeeName} />
          <Field label="Email Address" value={expense.emailAddress} />
          <Field label="Expense Type" value={expense.expenseType} />
          <Field label="Expense Name" value={expense.expenseName} />
          <Field label="Date" value={expense.date} />
          <Field label="Total" value={`$${Number(expense.total).toFixed(2)}`} />
          <Field
            label="Receipt"
            value={
              expense.receiptUrl ? (
                <a
                  href={expense.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                >
                  View receipt <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null
            }
          />
          <Field label="Receipt Date" value={expense.receiptDate} />
          <Field label="Client Name" value={expense.clientName ?? 'In-house'} />
          <Field label="Approved By" value={expense.approvedBy} />
          <Field
            label="Status"
            value={<StatusBadge status={expense.processed} />}
          />
          <Field label="Processed Date" value={expense.processedDate} />
          <Field
            label="Created"
            value={new Date(expense.createdAt).toLocaleString()}
          />
          <Field
            label="Updated"
            value={new Date(expense.updatedAt).toLocaleString()}
          />
        </dl>
      </div>
      <div className="flex flex-wrap gap-3">
        {!expense.approvedBy && (
          <Button onClick={() => setApproveDialog(true)} className="gap-1.5">
            <CheckCircle className="h-4 w-4" />
            Approve
          </Button>
        )}
        {expense.processed !== 'paid' && (
          <Button
            variant="outline"
            onClick={handleProcess}
            disabled={process.isPending}
            className="gap-1.5"
          >
            <CreditCard className="h-4 w-4" />
            {process.isPending ? 'Processing…' : 'Mark as Paid'}
          </Button>
        )}
        <Button
          variant="outline"
          onClick={handleDelete}
          disabled={del.isPending}
          className="gap-1.5 text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
          {del.isPending ? 'Deleting…' : 'Delete'}
        </Button>
      </div>
      <Dialog open={approveDialog} onOpenChange={setApproveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Expense</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500 mb-4">
            Approving{' '}
            <span className="font-medium text-slate-900">
              {expense.expenseName}
            </span>{' '}
            for{' '}
            <span className="font-medium text-slate-900">
              {expense.employeeName}
            </span>
            . An email notification will be sent.
          </p>
          <label className="text-sm font-medium text-slate-700 block mb-1.5">
            Approved by
          </label>
          <Input
            placeholder="Enter your name"
            value={approverName}
            onChange={(e) => setApproverName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleApprove()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleApprove}
              disabled={!approverName.trim() || approve.isPending}
            >
              {approve.isPending ? 'Approving…' : 'Approve & Notify'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
