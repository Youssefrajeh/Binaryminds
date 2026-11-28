// A tiny app-wide notification store. Pages call toast.success("...") and the
// single <Toaster /> mounted in App renders the messages in the corner.

export type ToastTone = "success" | "error" | "info";

export interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

type Listener = (toasts: Toast[]) => void;

const DURATION_MS = 5000;
let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function emit() {
  for (const listener of listeners) listener(toasts);
}

export function dismissToast(id: number) {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function show(tone: ToastTone, message: string) {
  // The same message twice in a row just restarts its timer
  const existing = toasts.find((t) => t.message === message && t.tone === tone);
  if (existing) dismissToast(existing.id);
  const id = nextId++;
  toasts = [...toasts.slice(-2), { id, tone, message }];
  timers.set(id, setTimeout(() => dismissToast(id), DURATION_MS));
  emit();
  return id;
}

export const toast = {
  success: (message: string) => show("success", message),
  error: (message: string) => show("error", message),
  info: (message: string) => show("info", message),
};

export function subscribeToasts(listener: Listener) {
  listeners.add(listener);
  listener(toasts);
  return () => {
    listeners.delete(listener);
  };
}

/** Test helper: forget every toast */
export function resetToasts() {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  toasts = [];
  emit();
}
