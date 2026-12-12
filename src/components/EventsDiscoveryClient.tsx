"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import type { EventItem, UserProfile } from "@/types/domain";
import { COUNTRIES } from "@/lib/countries";
import { AuthModal } from "./AuthModal";
import { ActionModal, type ActiveAction } from "./ActionModal";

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

interface EventsDiscoveryClientProps {
  initialUser: UserProfile | null;
  initialEvents: EventItem[];
}

export function EventsDiscoveryClient({
  initialUser,
  initialEvents,
}: EventsDiscoveryClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [market, setMarket] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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
    <div className="font-bms min-h-screen bg-[var(--bms-bg)] text-[var(--bms-text-primary)]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-black/10 bg-[var(--bms-white)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={user ? "/explore" : "/"}
              className="flex items-center gap-2 text-[20px] font-bold text-[var(--bms-text-primary)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--bms-accent)] text-[14px] font-bold text-[var(--bms-white)]">
                LO
              </span>
              <span>Lead Orbit Events</span>
            </Link>
          </div>

          <nav aria-label="Events navigation" className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter events by country"
              value={market}
              onChange={(e) => setMarket(e.target.value)}
              className="rounded-[8px] border border-black/15 bg-[var(--bms-bg)] px-3 py-1.5 text-[14px] font-medium text-[var(--bms-text-primary)]"
            >
              <option value="ALL">All countries</option>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>

            {user && (
              <Link
                href="/dashboard"
                className="rounded-[8px] border border-black/15 bg-[var(--bms-white)] px-3 py-1.5 text-[14px] font-medium text-[var(--bms-text-primary)] transition-colors hover:bg-[var(--bms-bg)]"
              >
                {user.role === "SEEKER" ? "My Tickets" : "Provider Dashboard"}
              </Link>
            )}

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-[8px] border border-black/15 px-3 py-1.5 text-[14px] font-medium text-[var(--bms-text-body)] hover:bg-[var(--bms-bg)]"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-[8px] bg-[var(--bms-accent)] px-4 py-1.5 text-[14px] font-bold text-[var(--bms-white)] transition-opacity hover:opacity-90"
              >
                Sign in
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Search */}
      <section className="border-b border-black/5 bg-[var(--bms-white)] py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-4">
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-black/10 bg-[var(--bms-bg)] px-3 py-1 text-[14px] font-medium text-[var(--bms-text-body)] hover:text-[var(--bms-text-primary)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>All sections & sectors</span>
            </Link>
          </div>

          <h1 className="text-[24px] font-bold leading-[32px] text-[var(--bms-text-primary)] sm:text-[32px] sm:leading-[38px]">
            Networking Events & Summits
          </h1>
          <p className="mt-1 text-[16px] leading-[24px] text-[var(--bms-text-body)]">
            Choose an event category below to explore upcoming online, offline, and hybrid events.
          </p>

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
                placeholder="Search summits, meetups, workshops..."
                className="w-full bg-transparent text-[16px] text-[var(--bms-text-primary)] placeholder:text-[var(--bms-text-secondary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 rounded-[8px] bg-[var(--bms-white)] px-3 py-2 md:w-64">
              <MapPin className="h-5 w-5 shrink-0 text-[var(--bms-text-secondary)]" />
              <input
                type="text"
                aria-label="Event city"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City (e.g. Bengaluru, Austin)"
                className="w-full bg-transparent text-[16px] text-[var(--bms-text-primary)] placeholder:text-[var(--bms-text-secondary)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="rounded-[8px] bg-[var(--bms-accent)] px-6 py-2.5 text-[16px] font-bold text-[var(--bms-white)] transition-opacity hover:opacity-90"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* BookMyShow-style Event Category Poster Cards */}
        <section aria-labelledby="best-of-events-heading">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2
              id="best-of-events-heading"
              className="text-[24px] font-bold leading-[28px] text-[var(--bms-text-primary)]"
            >
              The Best Of Live & Networking Events
            </h2>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="rounded-[20px] border border-[var(--bms-accent)] px-4 py-1 text-[14px] font-medium text-[var(--bms-accent)] transition-colors hover:bg-[var(--bms-accent)] hover:text-[var(--bms-white)]"
              >
                Show all categories
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categoriesWithCounts.map((cat) => {
              const isActive = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((prev) => (prev === cat.name ? null : cat.name))
                  }
                  className={`group relative aspect-square w-full overflow-hidden rounded-[10px] text-left transition-transform duration-200 hover:-translate-y-1 ${
                    isActive ? "ring-4 ring-[var(--bms-accent)]" : ""
                  }`}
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
                  <div className="absolute inset-x-0 top-0 p-4 text-[var(--bms-white)]">
                    <p className="text-[20px] font-bold uppercase leading-[24px] tracking-tight drop-shadow-sm">
                      {cat.name}
                    </p>
                    <p className="mt-1 text-[14px] font-medium opacity-95">
                      {cat.count} {cat.count === 1 ? "Event" : "Events"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Listed Events inside selected category (or active search) */}
        {shouldShowEvents && (
          <section aria-labelledby="events-list-heading" className="mt-10">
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
                {filteredEvents.map((ev) => (
                  <article
                    key={ev.id}
                    className="flex flex-col justify-between overflow-hidden rounded-[10px] border border-black/10 bg-[var(--bms-white)] transition-shadow hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between bg-[var(--bms-bg)] px-5 py-3 text-[14px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--bms-accent)]">
                          <Calendar className="h-4 w-4" />
                          {ev.mode}
                        </span>
                        <span className="font-bold text-[var(--bms-text-primary)]">
                          {formatDate(ev.startAt)}
                        </span>
                      </div>
                      <div className="p-5">
                        <h3 className="text-[18px] font-bold leading-[24px] text-[var(--bms-text-primary)]">
                          {ev.title}
                        </h3>
                        <p className="mt-1 text-[14px] text-[var(--bms-text-secondary)]">
                          {ev.city} ({ev.market}) · {ev.venueOrLink}
                        </p>
                        <p className="mt-2 line-clamp-3 text-[16px] leading-[24px] text-[var(--bms-text-body)]">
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
                          {ev._count.registrations} / {ev.capacity}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRegisterClick(ev)}
                        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[8px] bg-[var(--bms-accent)] px-4 py-2.5 text-[16px] font-bold text-[var(--bms-white)] transition-opacity hover:opacity-90"
                      >
                        <span>Register / Get ticket</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                ))}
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
          { href: "/services", label: "Lead Gen", bg: "bg-[var(--uc-color-3)]", active: false },
          { href: "/events", label: "Networking", bg: "bg-[var(--bms-accent)]", active: true },
          { href: "/resale", label: "Reselling", bg: "bg-[var(--jdh-accent-burnt)]", active: false },
          { href: "/refer", label: "Referrals", bg: "bg-[var(--jdh-accent-green)]", active: false },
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
    </div>
  );
}
