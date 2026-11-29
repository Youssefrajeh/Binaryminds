import { useEffect, useId, useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { ConversationDto } from "@campushub/shared";
import { Nav } from "../components/Nav";
import { Footer } from "../components/Footer";
import { Avatar } from "../components/Avatar";
import {
  EventsIcon,
  LostFoundIcon,
  MarketplaceIcon,
  MessagesIcon,
  StudyGroupsIcon,
  type SectionIcon,
} from "../components/SectionIcons";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../lib/api";
import { formatEventDate, formatListTime } from "../lib/format";
import { listSavedEvents, type CampusEvent } from "../services/eventService";
import { listLostFoundPosts, type LostFoundPost } from "../services/lostFoundService";
import type { Listing } from "../services/listingService";

/** Each panel loads on its own so one failing request doesn't blank the page */
type Load<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

function useLoad<T>(loader: () => Promise<T>): Load<T> {
  const [state, setState] = useState<Load<T>>({ status: "loading" });
  useEffect(() => {
    let stale = false;
    loader()
      .then((data) => { if (!stale) setState({ status: "ready", data }); })
      .catch(() => { if (!stale) setState({ status: "error" }); });
    return () => { stale = true; };
    // The loaders are stable module-level functions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}

const loadConversations = async () => (await api.get<ConversationDto[]>("/conversations", { params: { tab: "inbox" } })).data;
const loadListings = async () => (await api.get<Listing[]>("/listings", { params: { mine: "true", limit: 4 } })).data;
const loadEvents = async () => {
  const { events } = await listSavedEvents();
  const now = Date.now();
  return events.filter((event) => event.status === "PUBLISHED" && new Date(event.startsAt).getTime() > now).slice(0, 3);
};
// Open reports first: those are the ones still waiting to be reunited
const loadLostFound = async () => {
  const { posts } = await listLostFoundPosts({ mine: true });
  return [...posts].sort((a, b) => Number(a.status === "RESOLVED") - Number(b.status === "RESOLVED")).slice(0, 4);
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const price = (cents: number) => `$${(cents / 100).toFixed(2)}`;

function Panel({
  icon: Icon,
  title,
  to,
  linkLabel,
  state,
  empty,
  children,
}: {
  icon: SectionIcon;
  title: string;
  to: string;
  linkLabel: string;
  state: Load<unknown[]>;
  empty: ReactNode;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="dash-panel flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-3">
        <Icon size="sm" />
        <h2 id={headingId} className="min-w-0 flex-1 text-base font-semibold text-ink">{title}</h2>
        <Link to={to} className="link shrink-0 text-sm">{linkLabel}<span className="sr-only"> ({title})</span></Link>
      </div>
      <div className="mt-4 flex-1">
        {state.status === "loading" && (
          <div role="status" className="space-y-3">
            <span className="sr-only">Loading {title.toLowerCase()}…</span>
            {[0, 1, 2].map((i) => (
              <div key={i} aria-hidden="true" className="flex items-center gap-3">
                <div className="h-9 w-9 shrink-0 rounded-lg bg-line/70 motion-safe:animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-2/3 rounded bg-line/80 motion-safe:animate-pulse" />
                  <div className="h-2.5 w-1/3 rounded bg-line/80 motion-safe:animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        )}
        {state.status === "error" && (
          <p className="rounded-xl bg-canvas px-4 py-6 text-center text-sm text-muted">Couldn't load this right now.</p>
        )}
        {state.status === "ready" && (state.data.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{empty}</div>
        ) : (
          <ul className="-mx-2 space-y-1">{children}</ul>
        ))}
      </div>
    </section>
  );
}

function Row({ to, media, title, meta, aside }: { to: string; media: ReactNode; title: ReactNode; meta: ReactNode; aside?: ReactNode }) {
  return (
    <li>
      <Link to={to} className="dash-row flex items-center gap-3 rounded-xl px-2 py-2">
        <span className="shrink-0">{media}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">{title}</span>
          <span className="block truncate text-xs text-muted">{meta}</span>
        </span>
        {aside}
      </Link>
    </li>
  );
}

const thumb = (url: string | null | undefined, label: string) =>
  url ? (
    <img src={url} alt="" className="h-10 w-10 rounded-lg object-cover" />
  ) : (
    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-xs font-semibold text-brand" aria-hidden="true">
      {label.slice(0, 2).toUpperCase()}
    </span>
  );

export function DashboardPage() {
  const { user } = useAuth();
  const { unreadTotal, requestCount } = useSocket();
  const conversations = useLoad(loadConversations);
  const listings = useLoad(loadListings);
  const events = useLoad<CampusEvent[]>(loadEvents);
  const lostFound = useLoad<LostFoundPost[]>(loadLostFound);

  const name = user?.profile?.displayName || user?.email?.split("@")[0] || "there";
  const firstName = name.split(" ")[0];

  const dms: Load<ConversationDto[]> = conversations.status === "ready"
    ? { status: "ready", data: conversations.data.filter((c) => c.type !== "GROUP" || !c.studyGroupId).sort((a, b) => b.unreadCount - a.unreadCount).slice(0, 4) }
    : conversations;
  const groups: Load<ConversationDto[]> = conversations.status === "ready"
    ? { status: "ready", data: conversations.data.filter((c) => c.studyGroupId).slice(0, 4) }
    : conversations;
  const activeListings = listings.status === "ready" ? listings.data.filter((l) => (l.status ?? "ACTIVE") === "ACTIVE").length : null;

  const stats = [
    { label: "Unread messages", value: unreadTotal, to: "/messages" },
    { label: "Message requests", value: requestCount, to: "/messages" },
    { label: "Active listings", value: activeListings, to: "/marketplace?mine=true" },
    { label: "Upcoming RSVPs", value: events.status === "ready" ? events.data.length : null, to: "/events?view=saved" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Nav />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-12">
        <div className="fade-up flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={name} src={user?.profile?.avatarUrl} className="h-12 w-12 shrink-0 text-base sm:h-14 sm:w-14 sm:text-lg" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted">{greeting()},</p>
              <h1 className="truncate text-2xl font-bold tracking-tight text-ink sm:text-3xl">{firstName}</h1>
            </div>
          </div>
          {/* Phones: full-width primary action with the other two side by side underneath */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Link to="/marketplace/new" className="btn-primary col-span-2">Sell an item</Link>
            <Link to="/lost-found/new" className="btn-secondary px-3 text-center">Report lost or found</Link>
            <Link to="/study-groups" className="btn-secondary px-3 text-center">Find a study group</Link>
          </div>
        </div>

        <ul className="fade-up mt-6 grid grid-cols-2 gap-3 sm:mt-8 lg:grid-cols-4" aria-label="At a glance">
          {stats.map((stat) => (
            <li key={stat.label}>
              <Link to={stat.to} className="dash-stat flex h-full flex-col rounded-2xl border border-line bg-surface px-4 py-3.5 shadow-sm sm:px-5 sm:py-4">
                <span className="block text-2xl font-bold text-ink tabular-nums">{stat.value ?? "–"}</span>
                <span className="mt-0.5 block text-xs font-medium text-muted">{stat.label}</span>
              </Link>
            </li>
          ))}
        </ul>

        {/* grid-cols-1 (minmax(0,1fr)) stops long names from widening panels past the screen */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:gap-5 md:grid-cols-2">
          <Panel icon={MessagesIcon} title="Recent messages" to="/messages" linkLabel="Open inbox" state={dms} empty="No conversations yet. Message a seller or classmate to get started.">
            {dms.status === "ready" && dms.data.map((c) => (
              <Row
                key={c.id}
                to={`/messages/${c.id}`}
                media={<Avatar name={c.name} src={c.members.find((m) => m.id !== user?.id)?.avatarUrl} className="h-10 w-10 text-xs" />}
                title={c.name}
                meta={c.lastMessage?.text || "No messages yet"}
                aside={
                  <span className="flex flex-col items-end gap-1">
                    {c.lastMessage && <span className="text-[11px] text-muted">{formatListTime(c.lastMessage.createdAt)}</span>}
                    {c.unreadCount > 0 && <span className="rounded-full bg-brand-fill px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{c.unreadCount}<span className="sr-only"> unread</span></span>}
                  </span>
                }
              />
            ))}
          </Panel>

          <Panel icon={EventsIcon} title="Your upcoming events" to="/events?view=saved" linkLabel="Saved events" state={events} empty={<>No upcoming RSVPs. <Link to="/events" className="link">Browse events</Link></>}>
            {events.status === "ready" && events.data.map((event) => (
              <Row
                key={event.id}
                to="/events?view=saved"
                media={thumb(event.imageUrl, event.title)}
                title={event.title}
                meta={`${formatEventDate(event.startsAt)} · ${event.location}`}
              />
            ))}
          </Panel>

          <Panel icon={MarketplaceIcon} title="Your listings" to="/marketplace?mine=true" linkLabel="Manage" state={listings} empty={<>You haven't listed anything. <Link to="/marketplace/new" className="link">Post a listing</Link></>}>
            {listings.status === "ready" && listings.data.map((listing) => (
              <Row
                key={listing.id}
                to={`/marketplace/${listing.id}`}
                media={thumb(listing.images[0]?.url, listing.title)}
                title={listing.title}
                meta={price(listing.priceCents)}
                aside={(listing.status ?? "ACTIVE") === "SOLD" && <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted">Sold</span>}
              />
            ))}
          </Panel>

          <Panel icon={StudyGroupsIcon} title="Your study groups" to="/study-groups" linkLabel="All groups" state={groups} empty={<>You're not in any study groups. <Link to="/study-groups" className="link">Find one</Link></>}>
            {groups.status === "ready" && groups.data.map((c) => (
              <Row
                key={c.id}
                to={`/study-groups/${c.studyGroupId}`}
                media={thumb(null, c.name)}
                title={c.name}
                meta={`${c.members.length} member${c.members.length === 1 ? "" : "s"}`}
                aside={c.unreadCount > 0 && <span className="rounded-full bg-brand-fill px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{c.unreadCount}<span className="sr-only"> unread</span></span>}
              />
            ))}
          </Panel>

          <div className="grid min-w-0 md:col-span-2">
            <Panel icon={LostFoundIcon} title="Your lost & found posts" to="/lost-found?mine=true" linkLabel="Manage" state={lostFound} empty={<>You haven't reported anything. <Link to="/lost-found/new" className="link">Report a lost or found item</Link></>}>
              {lostFound.status === "ready" && lostFound.data.map((post) => (
                <Row
                  key={post.id}
                  to="/lost-found?mine=true"
                  media={thumb(post.imageUrl, post.title)}
                  title={post.title}
                  meta={`${post.location} · ${formatListTime(post.createdAt)}`}
                  aside={
                    <span className="flex items-center gap-1.5">
                      {post.status === "RESOLVED" && <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted">Resolved</span>}
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${post.kind === "LOST" ? "bg-brand-soft text-brand" : "bg-success-soft text-success"}`}>
                        {post.kind === "LOST" ? "Lost" : "Found"}
                      </span>
                    </span>
                  }
                />
              ))}
            </Panel>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
