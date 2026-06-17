import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, 'db.json');

function readDb() {
  if (!fs.existsSync(DB_FILE)) return { expenses: [], nextId: 1 };
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return { expenses: [], nextId: 1 };
  }
}
function writeDb(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}
function fmt(r) {
  return { ...r, total: Number(r.total) };
}

const app = express();
app.use(cors());
app.use(express.json());

// GET /api/expenses
app.get('/api/expenses', (req, res) => {
  const db = readDb();
  let list = [...db.expenses].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  if (req.query.status)
    list = list.filter((e) => e.processed === req.query.status);
  if (req.query.employeeName)
    list = list.filter((e) =>
      e.employeeName
        .toLowerCase()
        .includes(req.query.employeeName.toLowerCase())
    );
  res.json(list.map(fmt));
});

// GET /api/expenses/summary
app.get('/api/expenses/summary', (req, res) => {
  const db = readDb();
  const rows = db.expenses;
  const totalAmount = rows.reduce((s, r) => s + Number(r.total), 0);
  const typeMap = {};
  for (const r of rows) {
    if (!typeMap[r.expenseType])
      typeMap[r.expenseType] = { count: 0, total: 0 };
    typeMap[r.expenseType].count++;
    typeMap[r.expenseType].total += Number(r.total);
  }
  const byType = Object.entries(typeMap).map(([expenseType, d]) => ({
    expenseType,
    ...d,
  }));
  const recentActivity = [...rows]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)
    .map(fmt);
  res.json({
    totalExpenses: rows.length,
    totalAmount,
    pendingCount: rows.filter((r) => r.processed === 'pending').length,
    processedCount: rows.filter((r) => r.processed === 'paid').length,
    byType,
    recentActivity,
  });
});

// GET /api/expenses/pending
app.get('/api/expenses/pending', (req, res) => {
  const db = readDb();
  const list = db.expenses
    .filter((e) => e.processed === 'pending')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(list.map(fmt));
});

// POST /api/expenses/import
app.post('/api/expenses/import', (req, res) => {
  const db = readDb();
  const rows = req.body.rows || [];
  let imported = 0,
    skipped = 0;
  const errors = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r.employeeName) {
      errors.push(`Row ${i + 1}: missing employee name`);
      skipped++;
      continue;
    }
    db.expenses.push({
      id: db.nextId++,
      timestamp: new Date().toISOString(),
      processed: 'pending',
      approvedBy: null,
      processedDate: null,
      ...r,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    imported++;
  }
  writeDb(db);
  res.json({ imported, skipped, errors });
});

// GET /api/expenses/:id
app.get('/api/expenses/:id', (req, res) => {
  const db = readDb();
  const expense = db.expenses.find((e) => e.id === Number(req.params.id));
  if (!expense) return res.status(404).json({ error: 'Not found' });
  res.json(fmt(expense));
});

// POST /api/expenses
app.post('/api/expenses', (req, res) => {
  const db = readDb();
  const now = new Date().toISOString();
  const expense = {
    id: db.nextId++,
    timestamp: now,
    processed: 'pending',
    approvedBy: null,
    processedDate: null,
    receiptUrl: null,
    receiptDate: null,
    clientName: null,
    ...req.body,
    createdAt: now,
    updatedAt: now,
  };
  db.expenses.push(expense);
  writeDb(db);
  res.status(201).json(fmt(expense));
});

// PATCH /api/expenses/:id
app.patch('/api/expenses/:id', (req, res) => {
  const db = readDb();
  const idx = db.expenses.findIndex((e) => e.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.expenses[idx] = {
    ...db.expenses[idx],
    ...req.body,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  res.json(fmt(db.expenses[idx]));
});

// DELETE /api/expenses/:id
app.delete('/api/expenses/:id', (req, res) => {
  const db = readDb();
  const idx = db.expenses.findIndex((e) => e.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.expenses.splice(idx, 1);
  writeDb(db);
  res.status(204).send();
});

// PATCH /api/expenses/:id/approve
app.patch('/api/expenses/:id/approve', (req, res) => {
  const db = readDb();
  const idx = db.expenses.findIndex((e) => e.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.expenses[idx] = {
    ...db.expenses[idx],
    approvedBy: req.body.approvedBy,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  res.json(fmt(db.expenses[idx]));
});

// PATCH /api/expenses/:id/process
app.patch('/api/expenses/:id/process', (req, res) => {
  const db = readDb();
  const idx = db.expenses.findIndex((e) => e.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.expenses[idx] = {
    ...db.expenses[idx],
    processed: req.body.processed,
    processedDate: req.body.processedDate ?? null,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  res.json(fmt(db.expenses[idx]));
});

app.listen(3001, () =>
  console.log('API server running on http://localhost:3001')
);
