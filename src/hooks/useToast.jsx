import { useState, useCallback } from "react";
let listeners = [];
let toasts = [];
let nextId = 0;

function notify() { listeners.forEach((fn) => fn([...toasts])); }

export function toast({ title, description, variant = "default" }) {
  const id = ++nextId;
  toasts = [{ id, title, description, variant }, ...toasts].slice(0, 3);
  notify();
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); notify(); }, 4000);
}

export function useToast() {
  const [list, setList] = useState([...toasts]);
  const subscribe = useCallback((fn) => { listeners.push(fn); return () => { listeners = listeners.filter((l) => l !== fn); }; }, []);
  useState(() => { const unsub = subscribe(setList); return unsub; });
  return { toasts: list, toast, dismiss: (id) => { toasts = toasts.filter((t) => t.id !== id); notify(); } };
}
