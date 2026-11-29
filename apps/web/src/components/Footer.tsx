import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "./Logo";
import { useAuth } from "../context/AuthContext";
import {
  CollegeIcon,
  CourseFilesIcon,
  EditIcon,
  EventsIcon,
  HomeIcon,
  InfoIcon,
  LogInIcon,
  LostFoundIcon,
  MarketplaceIcon,
  MessagesIcon,
  ProfileIcon,
  SignUpIcon,
  StudentsIcon,
  StudyGroupsIcon,
  TermsIcon,
  type SectionIcon,
} from "./SectionIcons";

const heading = "text-xs font-semibold tracking-wide text-muted uppercase";
const linkClass =
  "group -mx-1.5 inline-flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-sm text-ink-soft transition-colors duration-200 hover:text-ink focus-visible:text-ink";
const label =
  "relative transition-transform duration-200 motion-safe:group-hover:translate-x-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-brand after:transition-transform after:duration-300 group-hover:after:scale-x-100 group-focus-visible:after:scale-x-100";

function FooterLink({ to, icon: Icon, children }: { to: string; icon: SectionIcon; children: ReactNode }) {
  return (
    <li>
      <Link to={to} className={linkClass}>
        <Icon />
        <span className={label}>{children}</span>
      </Link>
    </li>
  );
}

export function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 md:grid-cols-12 md:gap-8">
          <div className="col-span-2 sm:col-span-3 md:col-span-5">
            <Logo size="sm" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              A student-built platform for the Fanshawe College community.
              Not affiliated with or endorsed by Fanshawe College.
            </p>
          </div>

          <nav aria-label="Explore" className="col-span-2 sm:col-span-1 md:col-span-3">
            <p className={heading}>Explore</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:block sm:space-y-1.5">
              <FooterLink to="/" icon={HomeIcon}>Home</FooterLink>
              <FooterLink to="/marketplace" icon={MarketplaceIcon}>Marketplace</FooterLink>
              <FooterLink to="/lost-found" icon={LostFoundIcon}>Lost &amp; Found</FooterLink>
              <FooterLink to="/events" icon={EventsIcon}>Events</FooterLink>
              <FooterLink to="/study-groups" icon={StudyGroupsIcon}>Study groups</FooterLink>
              <FooterLink to="/files" icon={CourseFilesIcon}>Course files</FooterLink>
              <FooterLink to="/members" icon={StudentsIcon}>Find students</FooterLink>
              <FooterLink to="/messages" icon={MessagesIcon}>Messages</FooterLink>
            </ul>
          </nav>

          <nav aria-label="Account" className="md:col-span-2">
            <p className={heading}>Account</p>
            <ul className="mt-3 space-y-1">
              {isAuthenticated ? (
                <>
                  <FooterLink to="/profile" icon={ProfileIcon}>Your profile</FooterLink>
                  <FooterLink to="/profile/edit" icon={EditIcon}>Edit profile</FooterLink>
                </>
              ) : (
                <>
                  <FooterLink to="/register" icon={SignUpIcon}>Sign up</FooterLink>
                  <FooterLink to="/login" icon={LogInIcon}>Log in</FooterLink>
                </>
              )}
            </ul>
          </nav>

          <nav aria-label="About" className="md:col-span-2">
            <p className={heading}>About</p>
            <ul className="mt-3 space-y-1">
              <FooterLink to="/about" icon={InfoIcon}>About campus-hub</FooterLink>
              <FooterLink to="/terms" icon={TermsIcon}>Terms &amp; Conditions</FooterLink>
              <li>
                <a
                  href="https://www.fanshawec.ca"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  <CollegeIcon />
                  <span className={`${label} inline-flex items-center gap-1`}>
                    Fanshawe College
                    <svg viewBox="0 0 24 24" className="h-3 w-3 transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7 17L17 7M8 7h9v9" />
                    </svg>
                  </span>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-line pt-6 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} campus-hub. All rights reserved.</p>
          <p>
            Crafted by <span className="font-medium text-ink-soft">Binary Minds</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
