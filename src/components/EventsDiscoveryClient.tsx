"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  LocateFixed,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import type { EventItem, UserProfile } from "@/types/domain";
import { COUNTRIES } from "@/lib/countries";
import { detectLiveLocation } from "@/lib/geolocation";
import { AuthModal } from "./AuthModal";
import { ActionModal, type ActiveAction } from "./ActionModal";
import { SiteFooter } from "./SiteFooter";
import { MobileBottomNav } from "./MobileBottomNav";

interface EventCategoryConfig {
  name: string;
  image: string;
  gradient: string;
}

const EVENT_CATEGORIES: EventCategoryConfig[] = [
  {
    name: "Tech Summit",
    image: "/events/tech-summit.jpg",
    gradient: "linear-gradient(135deg, rgba(106,44,145,0.88) 0%, rgba(217,70,143,0.18) 65%)",
  },
  {
    name: "Industry Meetup",
    image: "/events/industry-meetup.jpg",
    gradient: "linear-gradient(135deg, rgba(21,101,192,0.82) 0%, rgba(142,209,252,0.18) 65%)",
  },
  {
    name: "RevOps & Channel",
    image: "/events/revops-channel.jpg",
    gradient: "linear-gradient(135deg, rgba(11,79,158,0.88) 0%, rgba(30,58,138,0.22) 65%)",
  },
  {
    name: "Online Briefing",
    image: "/events/online-briefing.jpg",
    gradient: "linear-gradient(135deg, rgba(29,78,216,0.84) 0%, rgba(96,165,250,0.18) 65%)",
  },
  {
    name: "Real Estate & Expansion",
    image: "/events/real-estate-expansion.jpg",
    gradient: "linear-gradient(135deg, rgba(13,148,136,0.86) 0%, rgba(56,189,248,0.18) 65%)",
  },
];

function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

interface EventsDiscoveryClientProps {
  initialUser: UserProfile | null;
  initialEvents: EventItem[];
  lockedCategory?: string;
}

export function EventsDiscoveryClient({
  initialUser,
  initialEvents,
  lockedCategory,
}: EventsDiscoveryClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState(initialUser?.city || "");
  const [locating, setLocating] = useState(false);
  const [market, setMarket] = useState(initialUser?.market || "ALL");
  const selectedCategory = lockedCategory ?? null;
  const [loading, setLoading] = useState(false);
  const [eventsHeroUrl, setEventsHeroUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !Array.isArray(json?.categories)) return;
        const match = json.categories.find(
          (c: { slug?: string; heroImageUrl?: string | null }) =>
            c.slug === "networking-events"
        );
        if (match?.heroImageUrl) setEventsHeroUrl(match.heroImageUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const [authOpen, setAuthOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<ActiveAction>(null);
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);

  const refreshEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("part", "NETWORKING");
      if (query.trim()) params.set("q", query.trim());
      if (location.trim()) params.set("location", location.trim());
      if (market !== "ALL") params.set("market", market);

      const res = await fetch(`/api/search?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [query, location, market]);

  const categoriesWithCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ev of events) {
      counts.set(ev.category, (counts.get(ev.category) ?? 0) + 1);
    }
    const base = EVENT_CATEGORIES.map((cat) => ({
      ...cat,
      count: counts.get(cat.name) ?? 0,
    }));
    // Include any extra dynamic categories created in DB
    for (const [name, count] of counts.entries()) {
      if (!EVENT_CATEGORIES.some((c) => c.name === name)) {
        base.push({
          name,
          image: "/events/tech-summit.jpg",
          gradient: "linear-gradient(135deg, rgba(51,51,51,0.86) 0%, rgba(220,53,75,0.22) 65%)",
          count,
        });
      }
    }
    return base;
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (selectedCategory && ev.category !== selectedCategory) return false;
      if (market !== "ALL" && ev.market !== market) return false;
      if (location.trim()) {
        const loc = location.trim().toLowerCase();
        if (
          !ev.city.toLowerCase().includes(loc) &&
          !ev.venueOrLink.toLowerCase().includes(loc)
        ) {
          return false;
        }
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        if (
          !ev.title.toLowerCase().includes(q) &&
          !ev.category.toLowerCase().includes(q) &&
          !ev.keywords.toLowerCase().includes(q) &&
          !ev.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [events, selectedCategory, market, location, query]);

  const shouldShowEvents =
    Boolean(selectedCategory) ||
    Boolean(query.trim()) ||
    Boolean(location.trim()) ||
    market !== "ALL";

  function handleRegisterClick(ev: EventItem) {
    const action: ActiveAction = { type: "EVENT", item: ev };
    if (!user) {
      setPendingAction(action);
      setAuthOpen(true);
      return;
    }
    setActiveAction(action);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  return (
    <div className="font-bms min-h-screen bg-[var(--bms-bg)] pb-16 text-[var(--bms-text-primary)] sm:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-black/10 bg-[var(--bms-white)] shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={user ? "/explore" : "/"}
              className="flex items-center gap-2.5 text-[20px] font-bold tracking-tight text-[var(--bms-text-primary)]"
            >
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-[8px] border border-black/10 bg-[var(--bms-white)] p-0.5 shadow-xs">
                <img
                  src="/lead-orbit-logo.jpg"
                  alt="Lead Orbit logo"
                  className="h-8 w-8 scale-125 object-contain"
                />
              </span>
              <span>Lead Orbit Events</span>
            </Link>
            <span className="hidden rounded-[20px] bg-[#FFF0F2] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--bms-accent)] sm:inline-block">
              Live &amp; Networking
            </span>
          </div>

          <nav aria-label="Events navigation" className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex items-center rounded-[8px] border border-black/10 bg-[var(--bms-bg)] px-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-[var(--bms-accent)]" />
              <select
                aria-label="Filter events by country"
                value={market}
                onChange={(e) => setMarket(e.target.value)}
                className="max-w-[125px] truncate bg-transparent py-1.5 pl-1.5 pr-2 text-[13px] font-semibold text-[var(--bms-text-primary)] focus:outline-none sm:max-w-none"
              >
                <option value="ALL">All countries</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {user && (
              <Link
                href="/dashboard"
                className="rounded-[8px] border border-black/10 bg-[var(--bms-white)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--bms-text-primary)] transition-colors hover:bg-[var(--bms-bg)]"
              >
                {user.role === "SEEKER" ? "My Tickets" : "Provider Dashboard"}
              </Link>
            )}

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-[8px] border border-black/10 px-3.5 py-1.5 text-[13px] font-semibold text-[var(--bms-text-body)] transition-colors hover:bg-[var(--bms-bg)]"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-[8px] bg-[var(--bms-accent)] px-4 py-1.5 text-[14px] font-bold text-[var(--bms-white)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98]"
              >
                Sign in
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section — BookMyShow Conversion Banner */}
      <section className="border-b border-black/5 bg-gradient-to-r from-[#FFF5F6] via-[var(--bms-white)] to-[var(--bms-bg)] py-8 sm:py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-5">
            <Link
              href={lockedCategory ? "/events" : "/explore"}
              className="inline-flex items-center gap-1.5 rounded-[20px] border border-black/10 bg-[var(--bms-white)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--bms-text-body)] shadow-xs transition-colors hover:border-[var(--bms-accent)] hover:text-[var(--bms-accent)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{lockedCategory ? "All event categories" : "All sections & sectors"}</span>
            </Link>
          </div>

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-[20px] bg-[#FFF0F2] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--bms-accent)]">
                <Calendar className="h-3.5 w-3.5" />
                Online · Offline · Hybrid Summits
              </span>
              <h1 className="mt-3 text-[28px] font-bold leading-[34px] tracking-tight text-[var(--bms-text-primary)] sm:text-[34px] sm:leading-[42px]">
                {lockedCategory ? lockedCategory : "Networking Events & Summits"}
              </h1>
              <p className="mt-2 text-[15px] leading-[22px] text-[var(--bms-text-body)] sm:text-[16px]">
                {lockedCategory
                  ? `Browse and register for all listed ${lockedCategory} events with instant ticket codes.`
                  : "Choose an event category below to explore upcoming online, offline, and hybrid business events."}
              </p>
            </div>

            <div className="hidden w-80 shrink-0 overflow-hidden rounded-[12px] border border-black/10 bg-[var(--bms-white)] shadow-md md:block lg:w-96">
              <div className="relative h-44 w-full overflow-hidden">
                <img
                  src={
                    EVENT_CATEGORIES.find(
                      (c) => c.name.toLowerCase() === (lockedCategory ?? "").toLowerCase()
                    )?.image ??
                    eventsHeroUrl ??
                    "/events/tech-summit.jpg"
                  }
                  alt={lockedCategory ?? "Networking Events & Summits"}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute left-3 top-3">
                  <span className="inline-flex items-center gap-1 rounded-[20px] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--bms-accent)] shadow-xs">
                    <Calendar className="h-3.5 w-3.5" />
                    {lockedCategory ?? "All Event Categories"}
                  </span>
                </div>
                <div className="absolute inset-x-3 bottom-3 text-white">
                  <p className="text-[20px] font-bold leading-[24px]">
                    {filteredEvents.length} Live {filteredEvents.length === 1 ? "Event" : "Events"}
                  </p>
                  <p className="text-[12px] text-white/85">
                    Instant in-platform ticket code
                  </p>
                </div>
              </div>
            </div>
          </div>

          {lockedCategory && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void refreshEvents();
            }}
            className="mt-5 flex flex-col gap-3 rounded-[10px] border border-black/10 bg-[var(--bms-bg)] p-2.5 md:flex-row md:items-center"
          >
            <div className="flex flex-1 items-center gap-2 rounded-[8px] bg-[var(--bms-white)] px-3 py-2">
              <Search className="h-5 w-5 shrink-0 text-[var(--bms-text-secondary)]" />
              <input
                type="text"
                aria-label="Search events"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${lockedCategory} events...`}
                className="w-full bg-transparent text-[16px] text-[var(--bms-text-primary)] placeholder:text-[var(--bms-text-secondary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 rounded-[8px] bg-[var(--bms-white)] px-3 py-2 md:w-72">
              <MapPin className="h-5 w-5 shrink-0 text-[var(--bms-text-secondary)]" />
              <input
                type="text"
                aria-label="Event city"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City (e.g. Bengaluru, Austin)"
                className="w-full bg-transparent text-[16px] text-[var(--bms-text-primary)] placeholder:text-[var(--bms-text-secondary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={async () => {
                  setLocating(true);
                  try {
                    const detected = await detectLiveLocation();
                    setLocation(detected.city);
                    if (detected.countryCode) setMarket(detected.countryCode);
                  } catch {
                    // ignore permission denied silently
                  } finally {
                    setLocating(false);
                  }
                }}
                disabled={locating}
                title="Use my live location"
                className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-black/10 bg-[var(--bms-bg)] px-2 py-1 text-[11px] font-semibold text-[var(--bms-accent)] hover:border-[var(--bms-accent)] disabled:opacity-50"
              >
                <LocateFixed className="h-3.5 w-3.5" />
                <span>{locating ? "..." : "Live"}</span>
              </button>
            </div>

            <button
              type="submit"
              className="rounded-[8px] bg-[var(--bms-accent)] px-6 py-2.5 text-[16px] font-bold text-[var(--bms-white)] transition-opacity hover:opacity-90"
            >
              Search
            </button>
          </form>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* BookMyShow-style Event Category Poster Cards (shown on /events) */}
        {!lockedCategory && (
          <section aria-labelledby="best-of-events-heading">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2
                id="best-of-events-heading"
                className="text-[24px] font-bold leading-[28px] text-[var(--bms-text-primary)]"
              >
                The Best Of Live & Networking Events
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {categoriesWithCounts.map((cat) => (
                <Link
                  key={cat.name}
                  href={`/events/${slugifyCategory(cat.name)}`}
                  className="group relative aspect-square w-full overflow-hidden rounded-[10px] text-left transition-transform duration-200 hover:-translate-y-1"
                >
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0"
                    style={{ background: cat.gradient }}
                  />
                  <div className="absolute inset-x-0 top-0 p-3 text-[var(--bms-white)] sm:p-4">
                    <p className="text-[15px] font-bold uppercase leading-[19px] tracking-tight drop-shadow-sm sm:text-[20px] sm:leading-[24px]">
                      {cat.name}
                    </p>
                    <p className="mt-1 text-[12px] font-medium opacity-95 sm:text-[14px]">
                      {cat.count} {cat.count === 1 ? "Event" : "Events"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Listed Events inside dedicated category page (or active search) */}
        {shouldShowEvents && (
          <section
            aria-labelledby="events-list-heading"
            className={lockedCategory ? "" : "mt-10"}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2
                id="events-list-heading"
                className="text-[24px] font-bold text-[var(--bms-text-primary)]"
              >
                {selectedCategory ? selectedCategory : "Matching Events"} ({filteredEvents.length})
              </h2>
            </div>

            {loading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-64 animate-pulse rounded-[10px] bg-white/70"
                  />
                ))}
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="rounded-[10px] bg-[var(--bms-white)] p-8 text-center">
                <p className="text-[18px] font-bold text-[var(--bms-text-primary)]">
                  No events found in this category
                </p>
                <p className="mt-1 text-[14px] text-[var(--bms-text-body)]">
                  Try choosing another category or clearing your city filter.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredEvents.map((ev) => {
                  const matchedCat = EVENT_CATEGORIES.find(
                    (c) => c.name.toLowerCase() === ev.category.toLowerCase()
                  );
                  const coverImage = matchedCat?.image ?? "/events/tech-summit.jpg";
                  return (
                    <article
                      key={ev.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-[10px] border border-black/10 bg-[var(--bms-white)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div>
                        {/* Visual Event Poster Header */}
                        <div className="relative h-44 w-full overflow-hidden rounded-t-[10px] bg-[var(--bms-bg)]">
                          <img
                            src={coverImage}
                            alt={ev.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 rounded-[4px] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--bms-accent)] shadow-sm">
                              <Calendar className="h-3.5 w-3.5" />
                              {ev.mode} · {ev.category}
                            </span>
                            <span className="rounded-[4px] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--bms-text-primary)] shadow-sm">
                              {formatDate(ev.startAt)}
                            </span>
                          </div>
                          <div className="absolute inset-x-3 bottom-2.5 text-[12px] font-semibold text-white">
                            {ev.city} ({ev.market}) · {ev.venueOrLink}
                          </div>
                        </div>

                        <div className="p-5">
                          <h3 className="text-[18px] font-bold leading-[24px] text-[var(--bms-text-primary)]">
                            {ev.title}
                          </h3>
                          <p className="mt-2 line-clamp-3 text-[15px] leading-[22px] text-[var(--bms-text-body)]">
                            {ev.description}
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-black/5 px-5 py-4">
                        <div className="flex items-center justify-between text-[14px]">
                          <span className="font-bold text-[var(--bms-text-primary)]">
                            {ev.ticketPrice === 0
                              ? "Free ticket"
                              : `${ev.currency} ${ev.ticketPrice}`}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[var(--bms-text-secondary)]">
                            <Users className="h-4 w-4" />
                            {ev._count.registrations} / {ev.capacity} registered
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRegisterClick(ev)}
                          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[8px] bg-[var(--bms-accent)] px-4 py-2.5 text-[15px] font-bold text-[var(--bms-white)] transition-opacity hover:opacity-90"
                        >
                          <span>Register / Get ticket</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Right-Edge Vertical Floating Segment Tabs */}
      <nav
        aria-label="Platform segment navigation"
        className="font-jdh fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-1.5 sm:flex"
      >
        {[
          { href: "/services/lead-generation", label: "Lead Gen", bg: "bg-[var(--uc-color-3)]", active: false },
          { href: "/services/networking-events", label: "Networking", bg: "bg-[var(--bms-accent)]", active: true },
          { href: "/services/reselling", label: "Reselling", bg: "bg-[var(--jdh-accent-burnt)]", active: false },
          { href: "/services/referrals", label: "Referrals", bg: "bg-[var(--jdh-accent-green)]", active: false },
        ].map((seg) => (
          <Link
            key={seg.href}
            href={seg.href}
            className={`rounded-l-[10px] py-3.5 text-[12px] font-bold tracking-wide text-white shadow-sm transition-all [writing-mode:vertical-rl] rotate-180 ${seg.bg} ${
              seg.active ? "px-3.5 ring-2 ring-white" : "px-2.5 opacity-90 hover:opacity-100"
            }`}
          >
            {seg.label}
          </Link>
        ))}
      </nav>

      <AuthModal
        open={authOpen}
        defaultRole="SEEKER"
        onClose={() => {
          setAuthOpen(false);
          setPendingAction(null);
        }}
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setMarket(loggedInUser.market || "ALL");
          setLocation(loggedInUser.city || "");
          if (pendingAction) {
            setActiveAction(pendingAction);
            setPendingAction(null);
          } else if (loggedInUser.role === "PROVIDER") {
            router.push("/dashboard");
          }
        }}
      />

      <ActionModal
        action={activeAction}
        onClose={() => setActiveAction(null)}
        onCompleted={() => {
          void refreshEvents();
        }}
      />
      <SiteFooter />
      <MobileBottomNav activePart="NETWORKING" />
    </div>
  );
}
