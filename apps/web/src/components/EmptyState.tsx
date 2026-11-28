import type { ReactNode } from "react";
import type { SectionIcon } from "./SectionIcons";

interface EmptyStateProps {
  icon: SectionIcon;
  title: string;
  message: ReactNode;
  /** Buttons or links that move the user forward */
  actions?: ReactNode;
  /** Heading level, so the page outline stays correct */
  as?: "h2" | "h3";
  className?: string;
}

/** Friendly "nothing here yet" panel with an icon and a next step */
export function EmptyState({ icon: Icon, title, message, actions, as: Heading = "h2", className = "mt-8" }: EmptyStateProps) {
  return (
    <div className={`empty-state group relative overflow-hidden rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center ${className}`}>
      <div
        className="pointer-events-none absolute -top-20 left-1/2 h-40 w-72 -translate-x-1/2 rounded-full opacity-15 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--brand), transparent 70%)" }}
        aria-hidden="true"
      />
      <div className="relative">
        <Icon size="lg" className="empty-state-icon" />
        <Heading className="mt-5 text-lg font-semibold text-ink">{title}</Heading>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">{message}</p>
        {actions && <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{actions}</div>}
      </div>
    </div>
  );
}
