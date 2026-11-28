import type { ReactNode } from "react";

/** Banner shown when a saved draft was put back into the form */
export function DraftNotice({ onDiscard, note }: { onDiscard: () => void; note?: string }) {
  return (
    <div role="status" className="alert-info flex flex-wrap items-center justify-between gap-3">
      <span>
        We restored your unsaved draft.{note ? ` ${note}` : ""}
      </span>
      <button type="button" onClick={onDiscard} className="font-semibold underline underline-offset-4 hover:no-underline">
        Discard draft
      </button>
    </div>
  );
}

/** "Saved as draft" hint next to the form's buttons */
export function DraftHint({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted" aria-live="polite">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-success" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
      Draft saved on this device
    </p>
  );
}

/** Sticky "how it will look" column next to a form */
export function PreviewPanel({ children }: { children: ReactNode }) {
  return (
    <aside aria-label="Preview" className="lg:sticky lg:top-24">
      <p className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Preview</p>
      <div aria-hidden="true" className="preview-card">{children}</div>
      <p className="mt-3 text-xs text-muted">This is how other students will see it.</p>
    </aside>
  );
}

/** Live character count under a text field */
export function CharCount({ value, max, id }: { value: string; max: number; id?: string }) {
  const near = value.length > max * 0.9;
  return (
    <span id={id} className={`text-xs tabular-nums ${near ? "text-brand" : "text-muted"}`}>
      {value.length}/{max}
    </span>
  );
}
