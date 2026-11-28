import { EventsIcon, LostFoundIcon, MarketplaceIcon, type SectionIcon } from "./SectionIcons";

interface Feature {
  title: string;
  description: string;
  detail: string;
  icon: SectionIcon;
}

const features: Feature[] = [
  {
    title: "Marketplace",
    description: "Sell textbooks and dorm gear to students in your program.",
    detail: "Post a listing in 30 seconds. No shipping — meet on campus.",
    icon: MarketplaceIcon,
  },
  {
    title: "Lost & Found",
    description: "Post what you lost or found with a photo and location.",
    detail: "Close the listing once it's reunited with its owner.",
    icon: LostFoundIcon,
  },
  {
    title: "Campus Events",
    description: "See what clubs and programs are running this week.",
    detail: "RSVP so organizers know who's coming.",
    icon: EventsIcon,
  },
];

export function Sections() {
  return (
    <section className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="fade-up max-w-xl">
          <p className="text-sm font-semibold tracking-wide text-brand uppercase">
            Features
          </p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Everything student life needs
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink-soft">
            Three tools that replace the scattered group chats and social‑media
            posts you're currently juggling.
          </p>
        </div>

        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group flex flex-col bg-surface p-8 transition-colors duration-300 hover:bg-canvas"
            >
              <feature.icon size="md" />
              <h3 className="mt-6 text-base font-semibold text-ink transition-colors group-hover:text-brand">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {feature.description}
              </p>
              <p className="mt-1 text-sm text-muted">
                {feature.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
