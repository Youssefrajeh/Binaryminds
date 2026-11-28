import { useEffect, useState } from "react";
import { dismissToast, subscribeToasts, type Toast } from "../lib/toast";

const toneStyles: Record<Toast["tone"], { bar: string; icon: string; path: string }> = {
  success: { bar: "bg-success", icon: "text-success bg-success-soft", path: "m5 12.5 4.5 4.5L19 7.5" },
  error: { bar: "bg-danger", icon: "text-danger bg-danger-soft", path: "M12 7v6M12 16.5h.01" },
  info: { bar: "bg-brand", icon: "text-brand bg-brand-soft", path: "M12 11v5M12 7.5h.01" },
};

/** Renders the notifications raised with toast.success / error / info */
export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => subscribeToasts(setItems), []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:items-end lg:bottom-6"
    >
      {items.map((item) => {
        const style = toneStyles[item.tone];
        return (
          <div
            key={item.id}
            role={item.tone === "error" ? "alert" : undefined}
            className="toast pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl border border-line bg-surface py-3 pr-3 pl-4 text-sm text-ink shadow-lg"
          >
            <span className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} aria-hidden="true" />
            <span className={`mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${style.icon}`} aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <path d={style.path} />
              </svg>
            </span>
            <p className="flex-1 pt-0.5 leading-snug">{item.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Dismiss notification"
              className="-m-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition hover:bg-canvas hover:text-ink"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M6 18L18 6" />
              </svg>
            </button>
            <span className={`toast-timer absolute bottom-0 left-0 h-0.5 w-full origin-left ${style.bar} opacity-40`} aria-hidden="true" />
          </div>
        );
      })}
    </div>
  );
}
