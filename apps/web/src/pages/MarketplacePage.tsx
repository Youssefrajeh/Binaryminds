import { useCallback, useEffect, useState } from "react";
import { useContentRemoval } from "../lib/useContentRemoval";
import { useUrlParam } from "../lib/useUrlParam";
import { Link } from "react-router";
import { Nav } from "../components/Nav";
import { ListingGridSkeleton } from "../components/Skeletons";
import api from "../lib/api";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { EmptyState } from "../components/EmptyState";
import { MarketplaceIcon } from "../components/SectionIcons";
import {
  getCachedFirstPage,
  setCachedFirstPage,
  type Category,
  type Listing,
} from "../services/listingService";

export function MarketplacePage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  // Filters live in the URL so Back from a listing (or a shared link) keeps them
  const [search, setSearch] = useUrlParam("search");
  const [categoryId, setCategoryId] = useUrlParam("category");
  const [categories, setCategories] = useState<Category[]>([]);
  const [condition, setCondition] = useUrlParam("condition");
  const [minPrice, setMinPrice] = useUrlParam("min");
  const [maxPrice, setMaxPrice] = useUrlParam("max");
  const [page, setPage] = useState(1);
  const [mineParam, setMineParam] = useUrlParam("mine");
  const mine = mineParam === "true";
  const setMine = (value: boolean) => setMineParam(value ? "true" : "");
  const [hasMore, setHasMore] = useState(false);
  const [fetching, setLoading] = useState(() => getCachedFirstPage() === null);
  const [loadError, setError] = useState("");
  const removeListing = useCallback((id: string) => setListings((current) => current.filter((listing) => listing.id !== id)), []);
  useContentRemoval("LISTING", removeListing);

  const priceInvalid =
    minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice);
  // An invalid price range is shown straight from the inputs; nothing is fetched
  const error = priceInvalid
    ? "Minimum price cannot be higher than maximum price."
    : loadError;
  const loading = !priceInvalid && fetching;

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await api.get<Category[]>("/listings/categories");
        setCategories(response.data);
      } catch (err) {
        console.error("Failed to load categories:", err);
      }
    }

    loadCategories();
  }, []);

  // A filter change goes back to the first page in the same render batch,
  // so the load effect never fetches a stale page number with new filters.
  function onFilter(setter: (value: string) => void) {
    return (e: { target: { value: string } }) => {
      setter(e.target.value);
      setPage(1);
    };
  }

  useEffect(() => {
    const trimmedSearch = search.trim();
    const unfiltered =
      !trimmedSearch && !categoryId && !condition && !minPrice && !maxPrice && !mine;

    if (priceInvalid) return;
    let stale = false;

    // If there is no filter and we already have the first page cached,
    // show it immediately without making another API request.
    const marketplaceCache = getCachedFirstPage();
    if (unfiltered && page === 1 && marketplaceCache) {
      // Showing the cache synchronously is the point: no loading flash
      // oxlint-disable-next-line react/set-state-in-effect
      setListings(marketplaceCache.listings);
      setHasMore(marketplaceCache.hasMore);
      setLoading(false);
      setError("");
      return;
    }

    async function loadListings() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get<Listing[]>("/listings", {
          params: {
            ...(trimmedSearch ? { search: trimmedSearch } : {}),
            ...(categoryId ? { categoryId } : {}),
            ...(condition ? { condition } : {}),
            ...(minPrice ? { minPrice } : {}),
            ...(maxPrice ? { maxPrice } : {}),
            ...(page > 1 ? { page } : {}),
            ...(mine ? { mine: "true" } : {}),
          },
        });

        if (stale) return;
        const more = response.headers?.["x-has-more"] === "true";
        setHasMore(more);
        setListings((current) => {
          if (page === 1) return response.data;
          // Pages are offsets, so a listing posted since the last page pushes
          // an already-shown listing onto this one; show each listing once
          const shown = new Set(current.map((listing) => listing.id));
          return [...current, ...response.data.filter((listing) => !shown.has(listing.id))];
        });

        // Only cache the first page of the unfiltered marketplace.
        if (unfiltered && page === 1) {
          setCachedFirstPage({ listings: response.data, hasMore: more });
        }
      } catch (err: any) {
        if (stale) return;
        console.error("Failed to load listings:", err);

        setError(
          err.response?.data?.error || "Failed to load marketplace listings.",
        );
      } finally {
        if (!stale) setLoading(false);
      }
    }

    // Typing waits 300ms so we don't send a request for every keystroke.
    if (trimmedSearch || minPrice || maxPrice) {
      const timer = setTimeout(() => {
        loadListings();
      }, 300);

      return () => { stale = true; clearTimeout(timer); };
    }

    // Initial Marketplace load happens immediately.
    loadListings();
    return () => { stale = true; };
  }, [search, categoryId, condition, minPrice, maxPrice, page, priceInvalid, mine]);

  return (
    <div className="min-h-screen bg-canvas">
      <Nav />

      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-10 lg:py-14">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:gap-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold sm:text-3xl lg:text-4xl">Marketplace</h1>
              <p className="mt-1 text-sm text-muted sm:mt-2 sm:text-lg">
                Buy and sell items with other Fanshawe students.
              </p>
            </div>
            <Link
              to="/marketplace/new"
              className="btn-primary shrink-0 whitespace-nowrap px-4 sm:px-6"
            >
              + Post<span className="sr-only sm:not-sr-only">&nbsp;a Listing</span>
            </Link>
          </div>

          <label className="flex w-fit items-center gap-2 text-sm font-medium text-ink"><input type="checkbox" className="h-4 w-4 accent-brand" checked={mine} onChange={(e) => { setMine(e.target.checked); setPage(1); }} />My listings</label>
          {/* Phones: search on its own row, then pairs. Tablets: search, then the four filters in one row */}
          <div className="grid min-w-0 grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_7rem_7rem]">
            <input
              type="text"
              aria-label="Search listings"
              value={search}
              onChange={onFilter(setSearch)}
              placeholder="Search listings..."
              className="field-input col-span-2 min-w-0 md:col-span-4 lg:col-span-1"
            />

            <select
              aria-label="Category"
              value={categoryId}
              onChange={onFilter(setCategoryId)}
              className="field-input min-w-0"
            >
              <option value="">All categories</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Condition"
              value={condition}
              onChange={onFilter(setCondition)}
              className="field-input min-w-0"
            >
              <option value="">All conditions</option>
              <option value="NEW">New</option>
              <option value="LIKE_NEW">Like New</option>
              <option value="GOOD">Good</option>
              <option value="FAIR">Fair</option>
              <option value="POOR">Poor</option>
            </select>

            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={minPrice}
              onChange={onFilter(setMinPrice)}
              placeholder="Min $"
              aria-label="Minimum price"
              className="field-input min-w-0"
            />

            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={maxPrice}
              onChange={onFilter(setMaxPrice)}
              placeholder="Max $"
              aria-label="Maximum price"
              className="field-input min-w-0"
            />
          </div>
        </div>

        {error && <div className="alert-error mt-8">{error}</div>}

        {loading && (listings.length === 0
          ? <ListingGridSkeleton compact />
          : <p role="status" className="mt-8 text-sm text-ink-soft">Updating listings...</p>)}

        {!loading && !error && listings.length === 0 && (
          <EmptyState
            icon={MarketplaceIcon}
            title="No listings found"
            message="Try changing your search or filters, or post something yourself."
            actions={<Link to="/marketplace/new" className="btn-primary px-5">Post a Listing</Link>}
          />
        )}

        {!error && listings.length > 0 && (
          // Two columns on phones, three on tablets, four from iPad landscape up
          <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {listings.map((listing) => (
              <Link
                key={listing.id}
                to={`/marketplace/${listing.id}`}
                className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-sm transition hover:-translate-y-1 hover:shadow-md sm:rounded-2xl"
              >
                {listing.images.length > 0 ? (
                  <img
                    src={listing.images[0].url}
                    alt={listing.title}
                    className={`aspect-[4/3] w-full object-contain p-2 sm:p-4 ${listing.status === "SOLD" ? "opacity-60" : ""}`}
                  />
                ) : (
                  // Keeps rows lined up when a listing has no photo
                  <div aria-hidden="true" className="flex aspect-[4/3] w-full items-center justify-center bg-brand-soft text-2xl font-semibold text-brand sm:text-3xl">
                    {listing.title.slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <p className="truncate text-[10px] font-medium uppercase tracking-wide text-muted sm:text-xs">
                      {listing.category.name}
                    </p>
                    {listing.status === "SOLD" && <StatusBadge tone="danger">Sold</StatusBadge>}
                    {listing.seller.id === user?.id && (
                      <StatusBadge tone="neutral">Your listing</StatusBadge>
                    )}
                  </div>

                  <h2 className="mt-1 line-clamp-2 text-sm font-semibold text-ink sm:text-base">
                    {listing.title}
                  </h2>

                  <p className="mt-2 hidden text-sm text-ink-soft line-clamp-2 lg:block">
                    {listing.description}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-1 pt-2 sm:pt-4">
                    <span className="text-base font-semibold text-ink sm:text-lg">
                      ${(listing.priceCents / 100).toFixed(2)}
                    </span>

                    <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] text-ink-soft sm:px-3 sm:py-1 sm:text-xs">
                      {listing.condition.replace("_", " ")}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {!loading && !error && hasMore && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              className="btn-secondary px-6"
            >
              Load more
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
