import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateExpense } from "../api.jsx";
import { ArrowLeft } from "lucide-react";
import { Button, Input, Label } from "../components/ui.jsx";
import { toast } from "../hooks/useToast.jsx";

const TYPES = ["Food", "Travel", "Accommodation", "Supplies", "Software", "Marketing", "LinkedIn membership", "Other"];

const schema = z.object({
  employeeName: z.string().min(1, "Required"),
  emailAddress: z.string().email("Valid email required"),
  expenseType: z.string().min(1, "Required"),
  expenseName: z.string().min(1, "Required"),
  date: z.string().min(1, "Required"),
  total: z.coerce.number().positive("Must be positive"),
  receiptUrl: z.string().optional(),
  receiptDate: z.string().optional(),
  clientName: z.string().optional(),
});

export default function ExpenseNew() {
  const [, setLoc] = useLocation();
  const create = useCreateExpense();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { employeeName: "", emailAddress: "", expenseType: "Food", expenseName: "", date: new Date().toISOString().split("T")[0], total: "", receiptUrl: "", receiptDate: "", clientName: "" },
  });

  function onSubmit(values) {
    create.mutate({ ...values, total: Number(values.total), receiptUrl: values.receiptUrl || undefined, receiptDate: values.receiptDate || undefined, clientName: values.clientName || undefined }, {
      onSuccess: () => { toast({ title: "Expense submitted" }); setLoc("/expenses"); },
      onError: () => toast({ title: "Failed to submit", variant: "destructive" }),
    });
  }

  function Field({ id, label, optional, children, error }) {
    return (
      <div className="space-y-1.5">
        <Label htmlFor={id}>{label} {optional && <span className="text-slate-400 font-normal">(optional)</span>}</Label>
        {children}
        {error && <p className="text-xs text-red-600">{error.message}</p>}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Button variant="ghost" size="sm" onClick={() => setLoc("/expenses")} className="gap-1.5"><ArrowLeft className="h-4 w-4" />Back</Button>
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">New Expense</h1>
        <p className="text-sm text-slate-500 mt-0.5">Submit a new expense entry for review</p>
      </div>
      <div className="bg-white border border-slate-200 rounded p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field id="employeeName" label="Employee Name" error={errors.employeeName}>
              <Input id="employeeName" placeholder="Full name" {...register("employeeName")} />
            </Field>
            <Field id="emailAddress" label="Email Address" error={errors.emailAddress}>
              <Input id="emailAddress" type="email" placeholder="employee@company.com" {...register("emailAddress")} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field id="expenseType" label="Expense Type" error={errors.expenseType}>
              <select id="expenseType" className="flex h-9 w-full rounded border border-slate-300 bg-white px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-slate-900" {...register("expenseType")}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field id="expenseName" label="Expense Name" error={errors.expenseName}>
              <Input id="expenseName" placeholder="e.g. Tim Hortons" {...register("expenseName")} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field id="date" label="Date" error={errors.date}>
              <Input id="date" type="date" {...register("date")} />
            </Field>
            <Field id="total" label="Total ($)" error={errors.total}>
              <Input id="total" type="number" step="0.01" min="0" placeholder="0.00" {...register("total")} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field id="receiptUrl" label="Receipt URL" optional error={errors.receiptUrl}>
              <Input id="receiptUrl" placeholder="https://…" {...register("receiptUrl")} />
            </Field>
            <Field id="receiptDate" label="Receipt Date" optional error={errors.receiptDate}>
              <Input id="receiptDate" type="date" {...register("receiptDate")} />
            </Field>
          </div>
          <Field id="clientName" label="Client Name / In-house" optional error={errors.clientName}>
            <Input id="clientName" placeholder="Client name or leave blank for in-house" {...register("clientName")} />
          </Field>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setLoc("/expenses")}>Cancel</Button>
            <Button type="submit" disabled={create.isPending}>{create.isPending ? "Submitting…" : "Submit Expense"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
