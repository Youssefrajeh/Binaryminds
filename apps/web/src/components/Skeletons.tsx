// Placeholder shapes shown while content loads. The visual blocks are hidden from
// screen readers; the status text is what assistive technology announces.
const block = "rounded bg-line/80 motion-safe:animate-pulse";

/** `compact` matches the Marketplace grid: two columns on phones, three on tablets, four from lg */
export function ListingGridSkeleton({ count = 6, label = "Loading listings...", compact = false }: { count?: number; label?: string; compact?: boolean }) {
  const grid = compact ? "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5" : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div role="status" className="mt-8">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={grid}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
            <div className="aspect-[4/3] w-full bg-line/60 motion-safe:animate-pulse" />
            <div className={`space-y-3 ${compact ? "p-3 sm:p-4" : "p-5"}`}>
              <div className={`${block} h-4 w-3/4`} />
              <div className={`${block} h-5 w-1/3`} />
              <div className={`${block} h-3 w-1/2`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Alternating sides and widths so the placeholder reads as a conversation
const bubbles = [
  { mine: false, width: "w-2/5" },
  { mine: true, width: "w-1/3" },
  { mine: false, width: "w-3/5" },
  { mine: false, width: "w-1/4" },
  { mine: true, width: "w-1/2" },
  { mine: true, width: "w-1/5" },
];

export function MessageThreadSkeleton({ label = "Loading messages…" }: { label?: string }) {
  return (
    <div role="status" className="py-4">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3">
        {bubbles.map((bubble, index) => (
          <div key={index} className={`flex ${bubble.mine ? "justify-end" : "justify-start"}`}>
            <div className={`h-9 ${bubble.width} rounded-2xl ${bubble.mine ? "bg-brand/15" : "bg-line/80"} motion-safe:animate-pulse`} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Rows of cards: files, reports, users, study groups */
export function ListSkeleton({ label, count = 4, className = "mt-6" }: { label: string; count?: number; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-line/70 motion-safe:animate-pulse" />
            <div className="flex-1 space-y-2.5">
              <div className={`${block} h-4 ${index % 2 ? "w-1/2" : "w-2/3"}`} />
              <div className={`${block} h-3 ${index % 2 ? "w-1/3" : "w-2/5"}`} />
            </div>
            <div className={`${block} hidden h-9 w-24 rounded-lg sm:block`} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A single item's page: image, title, text, actions */
export function DetailSkeleton({ label, image = true }: { label: string; image?: boolean }) {
  return (
    <div role="status" className="mt-8">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={`grid gap-8 ${image ? "md:grid-cols-2" : ""}`}>
        {image && <div className="aspect-[4/3] w-full rounded-2xl bg-line/60 motion-safe:animate-pulse" />}
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-6">
          <div className={`${block} h-6 w-3/4`} />
          <div className={`${block} h-5 w-1/4`} />
          <div className="space-y-2 pt-2">
            <div className={`${block} h-3 w-full`} />
            <div className={`${block} h-3 w-11/12`} />
            <div className={`${block} h-3 w-4/5`} />
          </div>
          <div className="flex gap-3 pt-4">
            <div className={`${block} h-10 w-32 rounded-lg`} />
            <div className={`${block} h-10 w-24 rounded-lg`} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Avatar, name and a few lines of details */
export function ProfileSkeleton({ label = "Loading profile…", className = "mt-8" }: { label?: string; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-5">
          <div className="h-20 w-20 shrink-0 rounded-full bg-line/70 motion-safe:animate-pulse" />
          <div className="flex-1 space-y-3">
            <div className={`${block} h-5 w-1/2`} />
            <div className={`${block} h-3 w-1/3`} />
          </div>
        </div>
        <div className="mt-8 space-y-2.5">
          <div className={`${block} h-3 w-full`} />
          <div className={`${block} h-3 w-5/6`} />
          <div className={`${block} h-3 w-2/3`} />
        </div>
      </div>
    </div>
  );
}

/** Labels and inputs while a form's data loads */
export function FormSkeleton({ label, fields = 4, className = "mt-8" }: { label: string; fields?: number; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-6">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className="space-y-2">
            <div className={`${block} h-3 w-24`} />
            <div className={`${block} ${index === fields - 1 ? "h-24" : "h-10"} w-full rounded-lg`} />
          </div>
        ))}
        <div className={`${block} h-10 w-32 rounded-lg`} />
      </div>
    </div>
  );
}