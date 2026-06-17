import { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { useImportExpenses } from "../api.jsx";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, X } from "lucide-react";
import { Button } from "../components/ui.jsx";
import { toast } from "../hooks/useToast.jsx";
import { cn } from "../lib/utils.jsx";

function parseExcelDate(v) {
  if (!v) return "";
  if (typeof v === "number") {
    const d = XLSX.SSF.parse_date_code(v);
    if (d) return `${d.y}-${String(d.m).padStart(2,"0")}-${String(d.d).padStart(2,"0")}`;
  }
  return typeof v === "string" ? v.trim() : String(v);
}

function normalizeRows(raw) {
  const rows = [], errors = [];
  for (let i = 0; i < raw.length; i++) {
    const r = {};
    for (const k of Object.keys(raw[i])) r[k.toLowerCase().trim()] = raw[i][k];
    const employeeName = String(r["name of the employee"] ?? r["employee name"] ?? r["employeename"] ?? "").trim();
    const emailAddress = String(r["email address"] ?? r["email"] ?? r["emailaddress"] ?? "").trim();
    const expenseType = String(r["expense type"] ?? r["expensetype"] ?? "Food").trim();
    const expenseName = String(r["expense name(ex: tim hortons)"] ?? r["expense name"] ?? r["expensename"] ?? "").trim();
    const date = parseExcelDate(r["date"] ?? r["expense date"]);
    const total = parseFloat(String(r["total"] ?? r["amount"] ?? "0").replace(/[^0-9.]/g,"")) || 0;
    const receiptUrl = String(r["receipt with date(ex 02-04-2023)"] ?? r["receipt url"] ?? r["receipt"] ?? "").trim() || undefined;
    const clientName = String(r["client name / in-house"] ?? r["client name"] ?? r["clientname"] ?? "").trim() || undefined;
    if (!employeeName) { errors.push(`Row ${i+2}: missing employee name`); continue; }
    rows.push({ employeeName, emailAddress: emailAddress || "unknown@company.com", expenseType: expenseType || "Other", expenseName: expenseName || "Unknown", date: date || new Date().toISOString().split("T")[0], total, receiptUrl, clientName });
  }
  return { rows, errors };
}

export default function Import() {
  const [dragOver, setDragOver] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [parseErrors, setParseErrors] = useState([]);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const fileRef = useRef(null);
  const importExpenses = useImportExpenses();

  function processFile(file) {
    setFileName(file.name); setParsed(null); setParseErrors([]); setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: "array", cellDates: true });
        const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { raw: false });
        const { rows, errors } = normalizeRows(raw);
        setParsed(rows); setParseErrors(errors);
      } catch (err) { toast({ title: "Failed to parse file", description: String(err), variant: "destructive" }); }
    };
    reader.readAsArrayBuffer(file);
  }

  function handleDrop(e) { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) processFile(f); }
  function handleInput(e) { const f = e.target.files?.[0]; if (f) processFile(f); }
  function handleImport() {
    if (!parsed?.length) return;
    importExpenses.mutate(parsed, {
      onSuccess: (r) => { setResult(r); toast({ title: `Imported ${r.imported} expense${r.imported !== 1 ? "s" : ""}` }); },
      onError: () => toast({ title: "Import failed", variant: "destructive" }),
    });
  }
  function reset() { setParsed(null); setParseErrors([]); setFileName(""); setResult(null); if (fileRef.current) fileRef.current.value = ""; }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Import Expenses</h1>
        <p className="text-sm text-slate-500 mt-0.5">Upload an Excel (.xlsx) or CSV file to bulk-import expense records</p>
      </div>
      <div className="bg-white border border-slate-200 rounded p-5">
        <div className="text-sm font-medium text-slate-900 mb-3">Expected columns</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {["Timestamp (auto)","Name of the employee","Email Address","Expense Type","Expense Name(Ex: Tim Hortons)","Date","Total","Receipt with Date(ex 02-04-2023)","Client Name / In-house"].map((col) => (
            <div key={col} className="text-xs text-slate-500 font-mono bg-slate-50 px-2 py-1 rounded truncate">{col}</div>
          ))}
        </div>
      </div>
      {!parsed && !result && (
        <div
          className={cn("border-2 border-dashed rounded-lg p-12 text-center transition-all cursor-pointer", dragOver ? "border-slate-900 bg-slate-50" : "border-slate-300 hover:border-slate-500 hover:bg-slate-50")}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="h-10 w-10 mx-auto text-slate-400 mb-3" />
          <div className="text-sm font-medium text-slate-900">Drop your Excel or CSV file here</div>
          <div className="text-xs text-slate-400 mt-1">or click to browse</div>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleInput} />
        </div>
      )}
      {parseErrors.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded p-4">
          <div className="flex items-center gap-2 text-amber-700 font-medium text-sm mb-2"><AlertCircle className="h-4 w-4" />{parseErrors.length} row{parseErrors.length !== 1 ? "s" : ""} skipped</div>
          <ul className="list-disc list-inside space-y-0.5">{parseErrors.map((e, i) => <li key={i} className="text-xs text-amber-700">{e}</li>)}</ul>
        </div>
      )}
      {parsed && !result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-slate-600" />
              <span className="text-sm font-medium text-slate-900">{fileName}</span>
              <span className="text-sm text-slate-400">— {parsed.length} rows parsed</span>
            </div>
            <button onClick={reset} className="p-1.5 rounded hover:bg-slate-100"><X className="h-4 w-4 text-slate-400" /></button>
          </div>
          <div className="bg-white border border-slate-200 rounded overflow-hidden">
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                  <tr>{["Employee","Email","Type","Expense Name","Date","Total","Client"].map((h) => <th key={h} className="text-left px-3 py-2.5 text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsed.map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-medium text-slate-900 whitespace-nowrap">{row.employeeName}</td>
                      <td className="px-3 py-2.5 text-slate-400 text-xs max-w-[140px] truncate">{row.emailAddress}</td>
                      <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{row.expenseType}</td>
                      <td className="px-3 py-2.5 max-w-[160px] truncate">{row.expenseName}</td>
                      <td className="px-3 py-2.5 text-slate-500 tabular-nums whitespace-nowrap">{row.date}</td>
                      <td className="px-3 py-2.5 font-semibold tabular-nums whitespace-nowrap">${row.total.toFixed(2)}</td>
                      <td className="px-3 py-2.5 text-slate-400 text-xs whitespace-nowrap">{row.clientName ?? "In-house"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={reset}>Cancel</Button>
            <Button onClick={handleImport} disabled={importExpenses.isPending || !parsed.length} className="gap-1.5">
              <Upload className="h-4 w-4" />{importExpenses.isPending ? "Importing…" : `Import ${parsed.length} expense${parsed.length !== 1 ? "s" : ""}`}
            </Button>
          </div>
        </div>
      )}
      {result && (
        <div className="bg-white border border-slate-200 rounded p-6 text-center space-y-4">
          <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto" />
          <div>
            <div className="text-lg font-bold text-slate-900">Import complete</div>
            <div className="text-sm text-slate-500 mt-1">{result.imported} imported · {result.skipped} skipped</div>
          </div>
          {result.errors?.length > 0 && (
            <div className="text-left bg-amber-50 border border-amber-200 rounded p-3">
              <div className="text-xs font-medium text-amber-700 mb-1">Errors:</div>
              {result.errors.map((e, i) => <div key={i} className="text-xs text-amber-700">{e}</div>)}
            </div>
          )}
          <Button onClick={reset}>Import another file</Button>
        </div>
      )}
    </div>
  );
}
