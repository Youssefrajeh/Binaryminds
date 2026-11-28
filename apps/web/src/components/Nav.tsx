import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { Avatar } from "./Avatar";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

const navLink =
  "nav-link whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-ink-soft 2xl:px-3";
const menuItem =
  "menu-item flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-ink-soft";

type Section = { to: string; label: string; match: (path: string) => boolean };

const starts = (...prefixes: string[]) => (path: string) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

const primary: Section[] = [
  { to: "/marketplace", label: "Marketplace", match: starts("/marketplace") },
  { to: "/lost-found", label: "Lost & Found", match: starts("/lost-found") },
  { to: "/events", label: "Events", match: (p) => starts("/events")(p) && !starts("/events/manage")(p) },
  { to: "/study-groups", label: "Study groups", match: starts("/study-groups") },
];

const secondary: Section[] = [
  { to: "/files", label: "Course files", match: starts("/files") },
  { to: "/members", label: "Find students", match: starts("/members", "/u") },
  { to: "/about", label: "About", match: starts("/about") },
];

const manageEvents: Section = { to: "/events/manage", label: "Event Management", match: starts("/events/manage") };
const admin: Section = { to: "/admin/reports", label: "Admin", match: starts("/admin") };

/** Small dropdown used by "More" and the account menu */
function Dropdown({
  label,
  button,
  active = false,
  align = "right",
  buttonClass,
  children,
}: {
  label: string;
  button: ReactNode;
  active?: boolean;
  align?: "left" | "right";
  buttonClass: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const { pathname } = useLocation();

  // Close when the route changes
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onPointer(e: MouseEvent) {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapper} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
        className={`${buttonClass} ${active ? "active" : ""}`}
      >
        {button}
      </button>
      {open && (
        <div
          id={menuId}
          className={`menu-panel absolute top-full z-40 mt-2 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-xl ${align === "right" ? "right-0" : "left-0"}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

const chevron = (
  <svg viewBox="0 0 24 24" className="menu-chevron h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export function Nav() {
  const { isAuthenticated, user, logout } = useAuth();
  const { pathname } = useLocation();
  const name =
    user?.profile?.displayName || user?.email?.split("@")[0] || "Profile";
  const [mobileOpen, setMobileOpen] = useState(false);
  const { unreadTotal, requestCount } = useSocket();
  const isStaff = user?.role === "ORGANIZER" || user?.role === "ADMINISTRATOR";
  const isAdmin = user?.role === "ADMINISTRATOR";
  const more = isStaff ? [...secondary, manageEvents] : secondary;
  const mobileOnly = isAuthenticated ? "lg:hidden" : "sm:hidden";
  const badge = unreadTotal + requestCount;
  const badgeEl =
    badge > 0 ? (
      <span
        className="rounded-full bg-brand-fill px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white"
        aria-label={`${badge} unread`}
      >
        {badge > 99 ? "99+" : badge}
      </span>
    ) : null;

  // Close the mobile menu when the route changes
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMobileOpen(false);
  }

  const current = (section: Section) => (section.match(pathname) ? "page" : undefined);
  const messagesActive = starts("/messages")(pathname);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
          <div className="shrink-0">
            <Logo animated />
          </div>

          {/* Desktop nav */}
          <nav
            aria-label="Main"
            className={`${isAuthenticated ? "hidden lg:flex" : "hidden sm:flex"} min-w-0 items-center justify-end gap-0.5 2xl:gap-1`}
          >
            {isAuthenticated ? (
              <>
                {primary.map((section) => (
                  <Link key={section.to} to={section.to} aria-current={current(section)} className={navLink}>
                    {section.label}
                  </Link>
                ))}
                <Link
                  to="/messages"
                  aria-current={messagesActive ? "page" : undefined}
                  className={`${navLink} flex items-center gap-1.5`}
                >
                  Messages
                  {badgeEl}
                </Link>
                <Dropdown
                  label="More pages"
                  active={more.some((s) => s.match(pathname))}
                  align="left"
                  buttonClass={`${navLink} flex items-center gap-1`}
                  button={<>More{chevron}</>}
                >
                  {(close) =>
                    more.map((section) => (
                      <Link key={section.to} to={section.to} aria-current={current(section)} onClick={close} className={menuItem}>
                        {section.label}
                      </Link>
                    ))
                  }
                </Dropdown>
                {isAdmin && (
                  <Link to={admin.to} aria-current={current(admin)} className={navLink}>
                    {admin.label}
                  </Link>
                )}
                <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
                <ThemeToggle />
                <Dropdown
                  label="Account menu"
                  active={starts("/profile")(pathname)}
                  buttonClass="nav-avatar ml-1 flex items-center gap-1 rounded-full p-1 pr-2 text-ink-soft"
                  button={
                    <>
                      <Avatar name={name} src={user?.profile?.avatarUrl} className="h-7 w-7 text-xs" />
                      {chevron}
                    </>
                  }
                >
                  {(close) => (
                    <>
                      <div className="border-b border-line px-3 pt-1.5 pb-2.5">
                        <p className="truncate text-sm font-semibold text-ink">{name}</p>
                        <p className="truncate text-xs text-muted">{user?.email}</p>
                      </div>
                      <div className="pt-1.5">
                        <Link to="/profile" onClick={close} className={menuItem}>Your profile</Link>
                        <Link to="/profile/edit" onClick={close} className={menuItem}>Edit profile</Link>
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            logout();
                          }}
                          className={`${menuItem} menu-item-danger`}
                        >
                          Log out
                        </button>
                      </div>
                    </>
                  )}
                </Dropdown>
              </>
            ) : (
              <>
                <ThemeToggle />
                <Link to="/about" aria-current={pathname === "/about" ? "page" : undefined} className={navLink}>
                  About
                </Link>
                <Link to="/login" aria-current={pathname === "/login" ? "page" : undefined} className={navLink}>
                  Log in
                </Link>
                <Link to="/register" className="btn-primary ml-1">
                  Sign up
                </Link>
              </>
            )}
          </nav>

          {/* Mobile controls */}
          <div className={`flex items-center gap-1 ${mobileOnly}`}>
            <ThemeToggle />
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={
                badge > 0
                  ? `Toggle menu, ${badge} unread messages`
                  : "Toggle menu"
              }
              className="relative flex h-10 w-10 items-center justify-center rounded-lg text-ink-soft transition hover:bg-canvas hover:text-ink"
            >
              {isAuthenticated && badge > 0 && !mobileOpen && (
                <span
                  className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-surface"
                  aria-hidden="true"
                />
              )}
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
              >
                {mobileOpen ? (
                  <path d="M6 6l12 12M6 18L18 6" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div id="mobile-nav" className={`max-h-[calc(100dvh-5rem)] overflow-y-auto border-t border-line bg-surface px-6 pb-4 pt-2 ${mobileOnly}`}>
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {isAuthenticated ? (
                <>
                  {primary.map((section) => (
                    <Link key={section.to} to={section.to} aria-current={current(section)} className={navLink}>
                      {section.label}
                    </Link>
                  ))}
                  <Link
                    to="/messages"
                    aria-current={messagesActive ? "page" : undefined}
                    className={`${navLink} flex items-center gap-1.5`}
                  >
                    Messages
                    {badgeEl}
                  </Link>
                  {more.map((section) => (
                    <Link key={section.to} to={section.to} aria-current={current(section)} className={navLink}>
                      {section.label}
                    </Link>
                  ))}
                  {isAdmin && (
                    <Link to={admin.to} aria-current={current(admin)} className={navLink}>
                      {admin.label}
                    </Link>
                  )}
                  <div className="my-2 h-px bg-line" aria-hidden="true" />
                  <Link to="/profile" aria-current={pathname === "/profile" ? "page" : undefined} className={`${navLink} flex items-center gap-2`}>
                    <Avatar name={name} src={user?.profile?.avatarUrl} className="h-7 w-7 text-xs" />
                    Your profile
                  </Link>
                  <Link to="/profile/edit" aria-current={pathname === "/profile/edit" ? "page" : undefined} className={navLink}>
                    Edit profile
                  </Link>
                  <button onClick={logout} className="btn-secondary nav-logout mt-2 w-full">
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/about" className={navLink}>About</Link>
                  <Link to="/login" className={navLink}>Log in</Link>
                  <Link to="/register" className="btn-primary mt-1 w-full">Sign up</Link>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      {isAuthenticated && !messagesActive && (
        <MobileTabBar pathname={pathname} badge={badge} name={name} avatarUrl={user?.profile?.avatarUrl} />
      )}
    </>
  );
}

const tabIcons: Record<string, ReactNode> = {
  home: <path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5" />,
  market: <><path d="M6 7h12l1 13H5L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" /></>,
  events: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  messages: <path d="M20 14a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8Z" />,
};

/** Fixed bottom bar with the most-used sections, on phones and tablets */
function MobileTabBar({ pathname, badge, name, avatarUrl }: { pathname: string; badge: number; name: string; avatarUrl?: string | null }) {
  const tabs = [
    { to: "/", label: "Home", icon: "home", active: pathname === "/" },
    { to: "/marketplace", label: "Market", icon: "market", active: starts("/marketplace")(pathname) },
    { to: "/events", label: "Events", icon: "events", active: starts("/events")(pathname) },
    { to: "/messages", label: "Chats", icon: "messages", active: false },
  ];
  return (
    <nav aria-label="Quick navigation" className="tab-bar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {tabs.map((tab) => (
          <li key={tab.to}>
            <Link to={tab.to} aria-current={tab.active ? "page" : undefined} className="tab-link">
              <span className="relative">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {tabIcons[tab.icon]}
                </svg>
                {tab.icon === "messages" && badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-4 rounded-full bg-brand-fill px-1 text-center text-[10px] leading-4 font-semibold text-white ring-2 ring-surface">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </span>
              {tab.label}
              {tab.icon === "messages" && badge > 0 && <span className="sr-only">, {badge} unread</span>}
            </Link>
          </li>
        ))}
        <li>
          <Link to="/profile" aria-current={starts("/profile")(pathname) ? "page" : undefined} className="tab-link">
            <Avatar name={name} src={avatarUrl} className="h-5 w-5 text-[9px]" />
            Profile
          </Link>
        </li>
      </ul>
    </nav>
  );
}
