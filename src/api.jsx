import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const STORAGE_KEY = 'expensetrack_expenses';

function loadExpenses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveExpenses(expenses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function nextId(expenses) {
  return expenses.length ? Math.max(...expenses.map((e) => e.id)) + 1 : 1;
}

function computeSummary(expenses) {
  const totalExpenses = expenses.length;
  const totalAmount = expenses.reduce((s, e) => s + Number(e.total), 0);
  const pendingCount = expenses.filter((e) => e.processed === 'pending').length;
  const processedCount = expenses.filter((e) => e.processed === 'paid').length;
  const byTypeMap = {};
  for (const e of expenses) {
    const t = e.expenseType;
    if (!byTypeMap[t]) byTypeMap[t] = { expenseType: t, count: 0, total: 0 };
    byTypeMap[t].count += 1;
    byTypeMap[t].total += Number(e.total);
  }
  const byType = Object.values(byTypeMap);
  const recentActivity = [...expenses]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 10);
  return { totalExpenses, totalAmount, pendingCount, processedCount, byType, recentActivity };
}

export const expensesKey = (p = {}) => ['expenses', p];
export const summaryKey = () => ['summary'];
export const pendingKey = () => ['pending'];
export const expenseKey = (id) => ['expense', id];

export function useExpenses(params = {}) {
  return useQuery({
    queryKey: expensesKey(params),
    queryFn: () => {
      let expenses = loadExpenses();
      if (params.status) expenses = expenses.filter((e) => e.processed === params.status);
      return expenses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
  });
}

export function useSummary() {
  return useQuery({ queryKey: summaryKey(), queryFn: () => computeSummary(loadExpenses()) });
}

export function usePending() {
  return useQuery({
    queryKey: pendingKey(),
    queryFn: () =>
      loadExpenses()
        .filter((e) => e.processed === 'pending')
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
  });
}

export function useExpense(id) {
  return useQuery({
    queryKey: expenseKey(id),
    queryFn: () => loadExpenses().find((e) => e.id === id) ?? null,
    enabled: !!id,
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => {
      const expenses = loadExpenses();
      const now = new Date().toISOString();
      const newExpense = {
        ...data, id: nextId(expenses), timestamp: now,
        processed: 'pending', approvedBy: null, processedDate: null,
        createdAt: now, updatedAt: now,
      };
      saveExpenses([...expenses, newExpense]);
      return newExpense;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: expensesKey() });
      qc.invalidateQueries({ queryKey: summaryKey() });
      qc.invalidateQueries({ queryKey: pendingKey() });
    },
  });
}

export function useUpdateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => {
      const expenses = loadExpenses();
      const idx = expenses.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Expense not found');
      const updated = { ...expenses[idx], ...data, updatedAt: new Date().toISOString() };
      expenses[idx] = updated;
      saveExpenses(expenses);
      return updated;
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: expensesKey() });
      qc.invalidateQueries({ queryKey: expenseKey(id) });
      qc.invalidateQueries({ queryKey: summaryKey() });
    },
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => {
      saveExpenses(loadExpenses().filter((e) => e.id !== id));
      return null;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: expensesKey() });
      qc.invalidateQueries({ queryKey: summaryKey() });
      qc.invalidateQueries({ queryKey: pendingKey() });
    },
  });
}

export function useApproveExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approvedBy }) => {
      const expenses = loadExpenses();
      const idx = expenses.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Expense not found');
      const updated = { ...expenses[idx], approvedBy, updatedAt: new Date().toISOString() };
      expenses[idx] = updated;
      saveExpenses(expenses);
      return updated;
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: expensesKey() });
      qc.invalidateQueries({ queryKey: expenseKey(id) });
      qc.invalidateQueries({ queryKey: pendingKey() });
      qc.invalidateQueries({ queryKey: summaryKey() });
    },
  });
}

export function useProcessExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, processed, processedDate }) => {
      const expenses = loadExpenses();
      const idx = expenses.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Expense not found');
      const updated = { ...expenses[idx], processed, processedDate, updatedAt: new Date().toISOString() };
      expenses[idx] = updated;
      saveExpenses(expenses);
      return updated;
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: expensesKey() });
      qc.invalidateQueries({ queryKey: expenseKey(id) });
      qc.invalidateQueries({ queryKey: summaryKey() });
    },
  });
}

export function useImportExpenses() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rows) => {
      const expenses = loadExpenses();
      let id = nextId(expenses);
      const now = new Date().toISOString();
      const newExpenses = rows.map((row) => ({
        ...row, id: id++, timestamp: row.timestamp || now,
        processed: row.processed || 'pending', approvedBy: row.approvedBy || null,
        processedDate: row.processedDate || null, createdAt: now, updatedAt: now,
      }));
      saveExpenses([...expenses, ...newExpenses]);
      return { imported: newExpenses.length, skipped: 0, errors: [] };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: expensesKey() });
      qc.invalidateQueries({ queryKey: summaryKey() });
      qc.invalidateQueries({ queryKey: pendingKey() });
    },
  });
}