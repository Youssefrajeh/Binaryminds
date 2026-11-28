import { useCallback, useEffect, useState } from "react";
import { useContentRemoval } from "../lib/useContentRemoval";
import { useClearUrlParams, useUrlParam } from "../lib/useUrlParam";
import { Link } from "react-router";
import { Nav } from "../components/Nav";
import { ReportButton } from "../components/ReportButton";
import { StatusBadge } from "../components/StatusBadge";
import { MessageButton } from "../components/MessageButton";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../lib/errors";
import { ListingGridSkeleton } from "../components/Skeletons";
import { EmptyState } from "../components/EmptyState";
import { LostFoundIcon } from "../components/SectionIcons";
import {
  categoryLabel,
  listLostFoundPosts,
  LOST_FOUND_CATEGORIES,
  resolveLostFoundPost,
  type LostFoundKind,
  type LostFoundCategory,
  type LostFoundPost,
} from "../services/lostFoundService";

// occurredOn is a calendar date, so show it in UTC to avoid an off-by-one day
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function LostFoundPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<LostFoundPost[]>([]);
  const removePost = useCallback((id: string) => setPosts((current) => current.filter((post) => post.id !== id)), []);
  useContentRemoval("LOST_FOUND_POST", removePost);
  // Filters live in the URL so Back navigation (or a shared link) keeps them
  const [search, setSearch] = useUrlParam("search");
  const [kindParam, setKind] = useUrlParam("kind");
  const [categoryParam, setCategory] = useUrlParam("category");
  const kind = (kindParam === "LOST" || kindParam === "FOUND" ? kindParam : "") as LostFoundKind | "";
  const category = (LOST_FOUND_CATEGORIES.some((c) => c.value === categoryParam) ? categoryParam : "") as LostFoundCategory | "";
  const [location, setLocation] = useUrlParam("location");
  const [from, setFrom] = useUrlParam("from");
  const [to, setTo] = useUrlParam("to");
  const [mineParam, setMineParam] = useUrlParam("mine");
  const mine = mineParam === "true";
  const clearUrlParams = useClearUrlParams();
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Retry the failed page rather than skipping it when Load more fails.
  const [loadedPage, setLoadedPage] = useState(0);

  const rangeInvalid = from !== "" && to !== "" && from > to;
  // An invalid date range is shown straight from the inputs; nothing is fetched
  const error = rangeInvalid ? "The start date must be on or before the end date." : loadError;
  const loading = !rangeInvalid && fetching;
  const hasFilters = !!(search.trim() || kind || category || location.trim() || from || to || mine);

  // A filter change goes back to the first page in the same render batch
  function onFilter<T extends string>(setter: (value: T) => void) {
    return (e: { target: { value: string } }) => {
      setter(e.target.value as T);
      setPage(1);
      setLoadedPage(0);
      setFetching(true);
      setLoadError("");
      setHasMore(false);
    };
  }

  function clearFilters() {
    clearUrlParams(["search", "kind", "category", "location", "from", "to", "mine"]);
    setPage(1);
    setLoadedPage(0);
    setFetching(true);
    setLoadError("");
    setHasMore(false);
  }

  useEffect(() => {
    if (rangeInvalid) return;

    // Ignore responses from filters the user has already moved past
    let stale = false;
    const trimmedSearch = search.trim();
    const trimmedLocation = location.trim();

    async function load() {
      setFetching(true);
      setLoadError("");
      try {
        const result = await listLostFoundPosts({
          search: trimmedSearch,
          kind,
          category,
          location: trimmedLocation,
          from,
          to,
          mine,
          page,
        });
        if (stale) return;
        setHasMore(result.hasMore);
        setPosts((current) => {
          if (page === 1) return result.posts;
          // A new report may shift offset pages while the student is browsing.
          const ids = new Set(current.map((post) => post.id));
          return [...current, ...result.posts.filter((post) => !ids.has(post.id))];
        });
        setLoadedPage(page);
      } catch (err) {
        if (!stale) setLoadError(apiErrorMessage(err, "Failed to load lost & found posts."));
      } finally {
        if (!stale) setFetching(false);
      }
    }

    // Typing waits 300ms so we don't send a request for every keystroke
    const timer = setTimeout(load, trimmedSearch || trimmedLocation ? 300 : 0);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [search, kind, category, location, from, to, mine, page, rangeInvalid, reloadKey]);

  async function handleResolve(id: string) {
    setActionError("");
    setResolvingId(id);
    try {
      const updated = await resolveLostFoundPost(id);
      setPosts((current) =>
        current.map((post) => (post.id === id ? { ...post, status: updated.status ?? "RESOLVED" } : post)),
      );
    } catch (err) {
      setActionError(apiErrorMessage(err, "Failed to mark the post as resolved."));
    } finally {
      setResolvingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <Nav />

      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-14">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Lost &amp; Found</h1>
            <p className="mt-2 text-ink-soft">
              Lost something on campus, or found something that isn't yours?
            </p>
          </div>
          <Link to="/lost-found/new" className="btn-primary whitespace-nowrap px-6">
            + Report an item
          </Link>
        </div>

        <section
          aria-label="Search and filter posts"
          className="mt-8 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            <div className="sm:col-span-2 lg:col-span-2">
              <label htmlFor="lf-search" className="field-label">
                Search
              </label>
              <input
                id="lf-search"
                type="search"
                maxLength={100}
                placeholder="Keywords, e.g. wallet"
                className="field-input"
                value={search}
                onChange={onFilter(setSearch)}
              />
            </div>

            <div>
              <label htmlFor="lf-filter-kind" className="field-label">
                Type
              </label>
              <select id="lf-filter-kind" className="field-input" value={kind} onChange={onFilter<LostFoundKind | "">(setKind)}>
                <option value="">All types</option>
                <option value="LOST">Lost</option>
                <option value="FOUND">Found</option>
              </select>
            </div>

            <div>
              <label htmlFor="lf-filter-category" className="field-label">
                Category
              </label>
              <select
                id="lf-filter-category"
                className="field-input"
                value={category}
                onChange={onFilter<LostFoundCategory | "">(setCategory)}
              >
                <option value="">All categories</option>
                {LOST_FOUND_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <label htmlFor="lf-filter-location" className="field-label">
                Location
              </label>
              <input
                id="lf-filter-location"
                type="text"
                maxLength={120}
                placeholder="e.g. Library"
                className="field-input"
                value={location}
                onChange={onFilter(setLocation)}
              />
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="lf-filter-from" className="field-label">
                From
              </label>
              <input
                id="lf-filter-from"
                type="date"
                className="field-input"
                value={from}
                max={to || undefined}
                onChange={onFilter(setFrom)}
              />
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="lf-filter-to" className="field-label">
                To
              </label>
              <input
                id="lf-filter-to"
                type="date"
                className="field-input"
                value={to}
                min={from || undefined}
                onChange={onFilter(setTo)}
              />
            </div>

            <div className="flex items-end gap-4 sm:col-span-2 lg:col-span-2">
              <label className="flex shrink-0 items-center gap-2 pb-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-brand"
                  checked={mine}
                  onChange={(e) => onFilter(setMineParam)({ target: { value: e.target.checked ? "true" : "" } })}
                />
                My posts
              </label>
              <button
                type="button"
                className="btn-secondary w-full"
                onClick={clearFilters}
                disabled={!hasFilters}
              >
                Clear filters
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div role="alert" className="alert-error mt-8">
            {error}
            {!rangeInvalid && (
              <button type="button" className="btn-secondary ml-3" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </button>
            )}
          </div>
        )}
        {actionError && (
          <div role="alert" className="alert-error mt-8">
            {actionError}
          </div>
        )}

        {loading && page === 1 && <ListingGridSkeleton label="Loading posts..." />}

        {!loading && !error && posts.length === 0 && (
          <EmptyState
            icon={LostFoundIcon}
            title={hasFilters ? "No posts match your filters" : "No posts yet"}
            message={hasFilters ? "Try a different keyword, or widen the date range." : "Be the first to report a lost or found item."}
            actions={hasFilters ? (
              <button type="button" className="btn-secondary px-5" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <Link to="/lost-found/new" className="btn-primary px-5">Report an item</Link>
            )}
          />
        )}

        {posts.length > 0 && !rangeInvalid && !(loading && page === 1) && (!error || page > 1) && (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => {
              const isOwner = user?.id === post.authorId;
              const resolved = post.status === "RESOLVED";
              return (
                <li
                  key={post.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm"
                >
                  {post.imageUrl ? (
                    <img
                      src={post.imageUrl}
                      alt={post.title}
                      loading="lazy"
                      className={`aspect-[4/3] w-full object-contain p-8 ${resolved ? "opacity-60" : ""}`}
                    />
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center bg-canvas text-sm text-muted">
                      No photo
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={post.kind === "LOST" ? "brand" : "neutral"}>
                        {post.kind === "LOST" ? "Lost" : "Found"}
                      </StatusBadge>
                      <StatusBadge tone={resolved ? "success" : "neutral"}>
                        {resolved ? "Resolved" : "Open"}
                      </StatusBadge>
                    </div>

                    <h2 className="mt-3 break-words text-lg font-semibold text-ink">{post.title}</h2>
                    <p className="mt-1 text-xs font-medium uppercase tracking-wide text-muted">
                      {categoryLabel(post.category)}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink-soft">{post.description}</p>

                    <dl className="mt-4 space-y-1 text-sm text-ink-soft">
                      <div className="flex gap-1.5">
                        <dt className="font-medium text-ink">Where:</dt>
                        <dd className="min-w-0 break-words">{post.location}</dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt className="font-medium text-ink">Posted by:</dt>
                        <dd className="min-w-0 break-words">
                          <Link to={isOwner ? "/profile" : `/u/${post.authorId}`} className="link">
                            {isOwner ? "You" : post.author?.profile?.displayName || "campus-hub student"}
                          </Link>
                        </dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt className="font-medium text-ink">When:</dt>
                        <dd>{formatDate(post.occurredOn)}</dd>
                      </div>
                    </dl>

                    <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                      <ReportButton targetType="LOST_FOUND_POST" targetId={post.id} ownerId={post.authorId} label={`Report post: ${post.title}`} />
                      {!isOwner && !resolved && (
                        <MessageButton recipientId={post.authorId} label="Message poster" className="btn-secondary" />
                      )}
                      {(isOwner || user?.role === "ADMINISTRATOR") && !resolved && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => handleResolve(post.id)}
                          disabled={resolvingId !== null}
                        >
                          {resolvingId === post.id ? "Saving..." : "Mark as Resolved"}
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {!error && hasMore && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => {
                setFetching(true);
                setPage(loadedPage + 1);
              }}
              className="btn-secondary px-6"
              disabled={loading}
            >
              {loading ? "Loading..." : "Load more"}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
