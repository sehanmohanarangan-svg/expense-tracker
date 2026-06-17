import emailjs from "@emailjs/browser";

export async function sendApprovalEmail(expense, approverName) {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  if (!serviceId || !templateId || !publicKey) { console.warn("EmailJS not configured"); return; }
  await emailjs.send(serviceId, templateId, {
    to_email: expense.emailAddress,
    employee_name: expense.employeeName,
    expense_name: expense.expenseName,
    expense_total: `$${Number(expense.total).toFixed(2)}`,
    expense_date: expense.date,
    approved_by: approverName,
    client_name: expense.clientName ?? "In-house",
  }, publicKey);
}
