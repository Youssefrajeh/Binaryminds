import type { ReactNode } from "react";

/*
 * 3D section icons: a glossy brand-red tile (see .icon-3d in index.css)
 * holding a filled white glyph with amber accents. Colours come from the
 * theme tokens, so the icons follow light and dark mode.
 */

const W = "#fff";
const ACCENT = "var(--logo-accent)";
const DETAIL = "var(--icon-base)";

type Size = "sm" | "md" | "lg";

function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="icon-3d-glyph">
      {children}
    </svg>
  );
}

function make(glyph: ReactNode) {
  return function SectionIcon({ size = "sm", className = "" }: { size?: Size; className?: string }) {
    return (
      <span className={`icon-3d icon-3d-${size} ${className}`} aria-hidden="true">
        <Glyph>{glyph}</Glyph>
      </span>
    );
  };
}

export type SectionIcon = ReturnType<typeof make>;

export const HomeIcon = make(
  <>
    <path d="M5 11h14v8.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5V11Z" fill={W} />
    <path d="M2.8 11.6 12 3.5l9.2 8.1a1 1 0 0 1-1.3 1.5L12 6.2l-7.9 6.9a1 1 0 0 1-1.3-1.5Z" fill={ACCENT} />
    <rect x="10" y="14.5" width="4" height="6.5" rx="1" fill={DETAIL} />
  </>,
);

export const MarketplaceIcon = make(
  <>
    <path d="M8.5 8V7a3.5 3.5 0 0 1 7 0v1" fill="none" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
    <path d="M5.2 8h13.6a1 1 0 0 1 1 .9l1 11a1.5 1.5 0 0 1-1.5 1.6H4.7a1.5 1.5 0 0 1-1.5-1.6l1-11a1 1 0 0 1 1-.9Z" fill={W} />
    <circle cx="8.5" cy="11" r="1.2" fill={DETAIL} />
    <circle cx="15.5" cy="11" r="1.2" fill={DETAIL} />
  </>,
);

export const LostFoundIcon = make(
  <>
    <path d="m15.5 15.5 5 5" stroke={ACCENT} strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="10.5" cy="10.5" r="7.5" fill={W} />
    <circle cx="10.5" cy="10.5" r="5" fill={DETAIL} opacity="0.16" />
    <path d="M8.6 8.9a2 2 0 1 1 2.6 1.9c-.5.2-.7.6-.7 1.1v.4" fill="none" stroke={DETAIL} strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="10.5" cy="14.4" r="0.95" fill={DETAIL} />
  </>,
);

export const EventsIcon = make(
  <>
    <rect x="3" y="4.5" width="18" height="16.5" rx="2.5" fill={W} />
    <path d="M3 7a2.5 2.5 0 0 1 2.5-2.5h13A2.5 2.5 0 0 1 21 7v2.5H3V7Z" fill={ACCENT} />
    <rect x="7" y="2.5" width="2" height="4.5" rx="1" fill={DETAIL} />
    <rect x="15" y="2.5" width="2" height="4.5" rx="1" fill={DETAIL} />
    <rect x="6.5" y="12.5" width="3" height="2.6" rx="0.7" fill={DETAIL} />
    <rect x="10.5" y="12.5" width="3" height="2.6" rx="0.7" fill={DETAIL} opacity="0.45" />
    <rect x="14.5" y="12.5" width="3" height="2.6" rx="0.7" fill={DETAIL} opacity="0.45" />
    <rect x="6.5" y="16.3" width="3" height="2.6" rx="0.7" fill={DETAIL} opacity="0.45" />
    <rect x="10.5" y="16.3" width="3" height="2.6" rx="0.7" fill={DETAIL} opacity="0.45" />
  </>,
);

export const StudyGroupsIcon = make(
  <>
    <circle cx="16.5" cy="7.5" r="3" fill={ACCENT} />
    <path d="M11.5 19.5a5 5 0 0 1 10 0v.5h-10v-.5Z" fill={ACCENT} />
    <circle cx="9" cy="8" r="3.6" fill={W} />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0v.5a.5.5 0 0 1-.5.5H3a.5.5 0 0 1-.5-.5V20Z" fill={W} />
  </>,
);

export const CourseFilesIcon = make(
  <>
    <path d="M6.5 2.5H14l5.5 5.5v12a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 20V4a1.5 1.5 0 0 1 1.5-1.5Z" fill={W} />
    <path d="M14 2.5V7a1 1 0 0 0 1 1h4.5L14 2.5Z" fill={ACCENT} />
    <rect x="8" y="11.5" width="8" height="1.6" rx="0.8" fill={DETAIL} />
    <rect x="8" y="15" width="8" height="1.6" rx="0.8" fill={DETAIL} opacity="0.5" />
    <rect x="8" y="18.2" width="5" height="1.6" rx="0.8" fill={DETAIL} opacity="0.5" />
  </>,
);

export const StudentsIcon = make(
  <>
    <path d="M6 11.5v4.3c0 1.8 2.7 3.7 6 3.7s6-1.9 6-3.7v-4.3l-6 3-6-3Z" fill={W} opacity="0.8" />
    <path d="M1.8 9.1 12 4l10.2 5.1L12 14.2 1.8 9.1Z" fill={W} />
    <path d="M20 10.2v5.3" stroke={ACCENT} strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="20" cy="17" r="1.6" fill={ACCENT} />
  </>,
);

export const MessagesIcon = make(
  <>
    <path d="M9 4h10.5A1.5 1.5 0 0 1 21 5.5V12a1.5 1.5 0 0 1-1.5 1.5H19v2.5l-3-2.5" fill={ACCENT} />
    <path d="M4.5 7.5h11A1.5 1.5 0 0 1 17 9v7a1.5 1.5 0 0 1-1.5 1.5H9l-4 3.5v-3.5h-.5A1.5 1.5 0 0 1 3 16V9a1.5 1.5 0 0 1 1.5-1.5Z" fill={W} />
    <circle cx="7" cy="12.5" r="1.1" fill={DETAIL} />
    <circle cx="10" cy="12.5" r="1.1" fill={DETAIL} />
    <circle cx="13" cy="12.5" r="1.1" fill={DETAIL} />
  </>,
);

export const ProfileIcon = make(
  <>
    <circle cx="12" cy="8" r="4.5" fill={W} />
    <path d="M3.5 20.5a8.5 8.5 0 0 1 17 0 .5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5Z" fill={W} />
    <path d="M8.5 16.5h7" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" />
  </>,
);

export const EditIcon = make(
  <>
    <path d="M15.2 4.3a2 2 0 0 1 2.8 0l1.7 1.7a2 2 0 0 1 0 2.8L9 19.5l-5 1 1-5L15.2 4.3Z" fill={W} />
    <path d="M5 15.5 4 20.5l5-1-4-4Z" fill={ACCENT} />
    <path d="m13.5 6 4.5 4.5" stroke={DETAIL} strokeWidth="1.5" />
  </>,
);

export const SignUpIcon = make(
  <>
    <circle cx="9.5" cy="8" r="4" fill={W} />
    <path d="M2 20.5a7.5 7.5 0 0 1 15 0 .5.5 0 0 1-.5.5h-14a.5.5 0 0 1-.5-.5Z" fill={W} />
    <circle cx="18" cy="15" r="4.2" fill={ACCENT} />
    <path d="M18 12.9v4.2M15.9 15h4.2" stroke={W} strokeWidth="1.7" strokeLinecap="round" />
  </>,
);

export const LogInIcon = make(
  <>
    <path d="M12 3h6.5A1.5 1.5 0 0 1 20 4.5v15a1.5 1.5 0 0 1-1.5 1.5H12V3Z" fill={W} />
    <circle cx="15" cy="12.5" r="1" fill={DETAIL} />
    <path d="M3 12h8.5" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" />
    <path d="m8.5 8 4 4-4 4" fill="none" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

export const InfoIcon = make(
  <>
    <circle cx="12" cy="12" r="9" fill={W} />
    <circle cx="12" cy="7.8" r="1.4" fill={ACCENT} />
    <rect x="10.8" y="10.4" width="2.4" height="7" rx="1.2" fill={DETAIL} />
  </>,
);

export const TermsIcon = make(
  <>
    <path d="M12 2.5 20 5.6v6.2c0 4.8-3.4 8.6-8 9.7-4.6-1.1-8-4.9-8-9.7V5.6l8-3.1Z" fill={W} />
    <path d="M12 2.5v19c4.6-1.1 8-4.9 8-9.7V5.6l-8-3.1Z" fill={DETAIL} opacity="0.12" />
    <path d="m8.3 12 2.5 2.5 4.9-5" fill="none" stroke={ACCENT} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

export const CollegeIcon = make(
  <>
    <path d="M2.5 9 12 3.5 21.5 9v1H2.5V9Z" fill={ACCENT} />
    <rect x="4.5" y="11" width="15" height="8" fill={W} />
    <rect x="2.5" y="19" width="19" height="2" rx="0.6" fill={W} />
    <rect x="6.5" y="12.5" width="1.8" height="5" rx="0.6" fill={DETAIL} opacity="0.4" />
    <rect x="15.7" y="12.5" width="1.8" height="5" rx="0.6" fill={DETAIL} opacity="0.4" />
    <path d="M10.3 19v-3.8a1.7 1.7 0 0 1 3.4 0V19" fill={DETAIL} />
  </>,
);
