"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Clock,
  Code2,
  ExternalLink,
  GitBranch,
  Globe,
  Heart,
  Home,
  LayoutGrid,
  LocateFixed,
  MapPin,
  Megaphone,
  Package,
  Phone,
  Search,
  Share2,
  Shield,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type {
  DirectoryBusinessItem,
  SearchResponse,
  UserProfile,
} from "@/types/domain";
import { SECTORS, type SectorMeta } from "@/lib/sectors";
import { detectLiveLocation } from "@/lib/geolocation";

interface DynamicCategoryTile {
  id: string;
  slug: string;
  name: string;
  href: string;
  imageUrl: string;
  heroImageUrl?: string | null;
}

const INITIAL_CATEGORY_TILES: DynamicCategoryTile[] = [
  { id: "lead-generation", slug: "lead-generation", name: "Lead Generation", href: "/services/lead-generation", imageUrl: "/categories/lead-generation.jpg" },
  { id: "networking-events", slug: "networking-events", name: "Networking Events", href: "/services/networking-events", imageUrl: "/categories/networking-events.jpg" },
  { id: "reselling", slug: "reselling", name: "Reselling", href: "/services/reselling", imageUrl: "/categories/reselling.jpg" },
  { id: "referrals", slug: "referrals", name: "Referrals", href: "/services/referrals", imageUrl: "/categories/referrals.jpg" },
  ...SECTORS.map((s) => ({
    id: s.slug,
    slug: s.slug,
    name: s.name,
    href: `/services/${s.slug}`,
    imageUrl: `/categories/${s.slug}.jpg`,
  })),
];
import { COUNTRIES } from "@/lib/countries";
import { AuthModal } from "./AuthModal";
import { ActionModal, type ActiveAction } from "./ActionModal";
import { SiteFooter } from "./SiteFooter";
import { MobileBottomNav } from "./MobileBottomNav";
import { ExploreShowcaseSections } from "./ExploreShowcaseSections";
import { UserProfileMenu } from "./UserProfileMenu";

export type PartTab = "ALL" | "LEAD_GEN" | "NETWORKING" | "RESELLING" | "REFER";
type MarketFilter = string;
type AudienceFilter = "ALL" | "B2B" | "B2C";

interface DiscoveryAppProps {
  initialUser: UserProfile | null;
  initialResults: SearchResponse;
  lockedPart?: Exclude<PartTab, "ALL">;
  lockedSector?: SectorMeta;
  showEntryGate?: boolean;
}

export function DiscoveryApp({
  initialUser,
  initialResults,
  lockedPart,
  lockedSector,
  showEntryGate = false,
}: DiscoveryAppProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [results, setResults] = useState<SearchResponse>(initialResults);
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState(initialUser?.city || "");
  const [area, setArea] = useState("");
  const [locating, setLocating] = useState(false);
  const [part, setPart] = useState<PartTab>(lockedPart ?? "ALL");
  const [market, setMarket] = useState<MarketFilter>(initialUser?.market || "ALL");
  const [audience, setAudience] = useState<AudienceFilter>("ALL");
  const [priority, setPriority] = useState<"BALANCED" | "NEAR_ME" | "TOP_RATED" | "FASTEST">("BALANCED");
  const [showAllOnHome, setShowAllOnHome] = useState(false);
  const [copiedShareId, setCopiedShareId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [categoryTiles, setCategoryTiles] = useState<DynamicCategoryTile[]>(INITIAL_CATEGORY_TILES);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if ((initialUser?.market || initialUser?.city) && (lockedPart || lockedSector)) {
      void runSearch({
        m: initialUser.market || "ALL",
        loc: initialUser.city || "",
      });
    }
    // Only apply initial profile market/city filter once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && Array.isArray(json?.categories) && json.categories.length > 0) {
          setCategoryTiles(json.categories);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [error, setError] = useState<string | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [authIntent, setAuthIntent] = useState<"DEFAULT" | "PROVIDER_FLOW">("DEFAULT");
  const [pendingAction, setPendingAction] = useState<ActiveAction>(null);
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const [directoryQuoteTarget, setDirectoryQuoteTarget] =
    useState<DirectoryBusinessItem | null>(null);
  const [dirReq, setDirReq] = useState("");
  const [dirBudget, setDirBudget] = useState("");
  const [dirDate, setDirDate] = useState("");
  const [dirSubmitting, setDirSubmitting] = useState(false);
  const [dirFeedback, setDirFeedback] = useState<{
    ok: boolean;
    message: string;
    claimUrl?: string;
    requirement?: string;
    budget?: string;
    preferredDate?: string;
  } | null>(null);

  async function handleDirectoryQuoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!directoryQuoteTarget || !dirReq.trim()) return;
    const reqText = dirReq.trim();
    const budgetText = dirBudget.trim();
    const dateText = dirDate.trim();
    setDirSubmitting(true);
    setDirFeedback(null);
    try {
      const res = await fetch("/api/directory/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          directoryId: directoryQuoteTarget.id,
          requirement: reqText,
          budget: budgetText || undefined,
          preferredDate: dateText || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDirFeedback({ ok: false, message: data.error || "Could not send request." });
      } else {
        setDirFeedback({
          ok: true,
          message:
            data.mode === "DIRECT_ENQUIRY"
              ? "Sent directly to this verified business's Lead Orbit inbox!"
              : "Lead saved on Lead Orbit! Send it directly to the business below so they can reply on Lead Orbit.",
          claimUrl: data.claimUrl,
          requirement: reqText,
          budget: budgetText || undefined,
          preferredDate: dateText || undefined,
        });
        setDirReq("");
        setDirBudget("");
        setDirDate("");
      }
    } catch {
      setDirFeedback({ ok: false, message: "Network error while saving request." });
    } finally {
      setDirSubmitting(false);
    }
  }

  const runSearch = useCallback(
    async (opts?: {
      q?: string;
      loc?: string;
      ar?: string;
      p?: PartTab;
      m?: MarketFilter;
      a?: AudienceFilter;
      pr?: "BALANCED" | "NEAR_ME" | "TOP_RATED" | "FASTEST";
    }) => {
      const qVal = opts?.q ?? query;
      const locVal = opts?.loc ?? location;
      const arVal = opts?.ar ?? area;
      const pVal = opts?.p ?? part;
      const mVal = opts?.m ?? market;
      const aVal = opts?.a ?? audience;
      const prVal = opts?.pr ?? priority;

      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (qVal.trim()) params.set("q", qVal.trim());
        if (locVal.trim()) params.set("location", locVal.trim());
        if (arVal.trim()) params.set("area", arVal.trim());
        params.set("part", lockedPart ?? pVal);
        params.set("market", mVal);
        params.set("audience", aVal);
        params.set("priority", prVal);
        if (lockedSector) params.set("sector", lockedSector.name);

        const res = await fetch(`/api/search?${params.toString()}`);
        if (!res.ok) throw new Error("Search request failed");
        const data = (await res.json()) as SearchResponse;
        setResults(data);
      } catch {
        setError("Could not load search results. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [query, location, area, part, market, audience, priority, lockedPart, lockedSector]
  );

  const availableAreas = React.useMemo(() => {
    const set = new Set<string>();
    for (const l of results.listings) {
      if (l.serviceAreas) {
        for (const a of l.serviceAreas.split(",")) {
          const trimmed = a.trim();
          if (trimmed) set.add(trimmed);
        }
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [results.listings]);

  const didMount = React.useRef(false);
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    void runSearch();
  }, [part, market, audience]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleUseLiveLocation() {
    setLocating(true);
    setError(null);
    try {
      const detected = await detectLiveLocation();
      setLocation(detected.city);
      const nextMarket = detected.countryCode || market;
      if (detected.countryCode) setMarket(detected.countryCode);
      void runSearch({ loc: detected.city, m: nextMarket });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Location permission denied. Please enter your city manually."
      );
    } finally {
      setLocating(false);
    }
  }

  function handleActionClick(action: ActiveAction) {
    if (!user) {
      setAuthIntent("DEFAULT");
      setPendingAction(action);
      setAuthOpen(true);
      return;
    }
    setActiveAction(action);
  }

  function handleProviderEntry() {
    if (user) {
      router.push("/dashboard");
      return;
    }
    setPendingAction(null);
    setAuthIntent("PROVIDER_FLOW");
    setAuthOpen(true);
  }

  function handleSeekerEntry() {
    router.push("/explore");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  useEffect(() => {
    if (!user) {
      setSavedIds(new Set());
      setFavoriteIds(new Set());
      return;
    }
    fetch("/api/bookmarks")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json) return;
        setSavedIds(new Set(json.savedListingIds ?? []));
        setFavoriteIds(new Set(json.favoriteProviderIds ?? []));
      })
      .catch(() => {});
  }, [user]);

  async function toggleBookmark(type: "SAVED_SERVICE" | "FAVORITE_BUSINESS", targetId: string) {
    if (!user) {
      setAuthIntent("DEFAULT");
      setAuthOpen(true);
      return;
    }
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        type === "SAVED_SERVICE"
          ? { type, listingId: targetId }
          : { type, providerId: targetId }
      ),
    });
    if (!res.ok) return;
    const json = await res.json();
    if (type === "SAVED_SERVICE") {
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (json.active) next.add(targetId);
        else next.delete(targetId);
        return next;
      });
    } else {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (json.active) next.add(targetId);
        else next.delete(targetId);
        return next;
      });
    }
  }

  async function copyShareLink(key: string, path: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopiedShareId(key);
      setTimeout(() => setCopiedShareId(null), 2000);
    } catch {
      setCopiedShareId(null);
    }
  }

  const shouldShowListings = Boolean(
    lockedPart || lockedSector || showAllOnHome || query.trim()
  );

  function renderSectorIcon(slug: string) {
    return (
      <img
        src={`/categories/${slug}.jpg`}
        alt={slug}
        className="h-12 w-12 object-contain sm:h-14 sm:w-14"
      />
    );
  }

  function getListingCardImage(segment: string, customImageUrl?: string | null) {
    if (customImageUrl && customImageUrl.trim().length > 0) {
      return customImageUrl;
    }
    const key = segment.toLowerCase();
    if (key.includes("home") || key.includes("office")) return "/cards/home-office-improvement.jpg";
    if (key.includes("it") || key.includes("software")) return "/cards/it-software.jpg";
    if (key.includes("marketing") || key.includes("revops")) return "/cards/marketing-revops.jpg";
    if (key.includes("insurance")) return "/cards/insurance.jpg";
    if (key.includes("real estate")) return "/cards/real-estate.jpg";
    const matched = categoryTiles.find((c) => c.name.toLowerCase() === key);
    return matched?.imageUrl ?? "/cards/it-software.jpg";
  }

  function getEventCardImage(category: string) {
    const key = category.toLowerCase();
    if (key.includes("tech")) return "/events/tech-summit.jpg";
    if (key.includes("industry") || key.includes("meetup")) return "/events/industry-meetup.jpg";
    if (key.includes("revops") || key.includes("channel")) return "/events/revops-channel.jpg";
    if (key.includes("online") || key.includes("briefing")) return "/events/online-briefing.jpg";
    if (key.includes("real estate") || key.includes("expansion")) return "/events/real-estate-expansion.jpg";
    return "/events/tech-summit.jpg";
  }

  function formatEventDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  if (showEntryGate) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-gradient-to-b from-[var(--jd-bg-light-blues)] via-[#F0F4FF] to-[var(--jd-bg-light-blues)]">
        <header className="font-jd sticky top-0 z-30 border-b border-[var(--uc-color-6)] bg-[var(--uc-color-8)]/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 text-[20px] font-bold tracking-tight text-[var(--jd-text-timer-countdown)]">
                <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-0.5 shadow-xs">
                  <img
                    src="/lead-orbit-logo.jpg"
                    alt="Lead Orbit logo"
                    className="h-8 w-8 scale-125 object-contain"
                  />
                </span>
                <span>Lead Orbit</span>
              </div>
              <span className="hidden rounded-[200px] bg-[var(--jd-bg-progress-track)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--jd-text-timer-countdown)] sm:inline-block">
                Global · B2B &amp; B2C
              </span>
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-[8px] border border-[var(--uc-color-6)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--uc-color-2)] transition-colors hover:bg-[var(--jd-bg-hover)]"
                >
                  Sign out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthIntent("DEFAULT");
                    setAuthOpen(true);
                  }}
                  className="rounded-[8px] bg-[var(--jd-bg-dc-primary)] px-4 py-1.5 text-[14px] font-semibold text-[var(--uc-color-8)] shadow-xs transition-all hover:bg-[var(--jd-bg-dc-primary-hover)] active:scale-[0.98]"
                >
                  Sign in
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
          <div className="text-center">
            <span className="font-jd inline-flex items-center gap-1.5 rounded-[200px] border border-[var(--uc-color-5)]/50 bg-[var(--uc-color-8)] px-3.5 py-1 text-[12px] font-bold text-[var(--jd-text-timer-countdown)] shadow-xs">
              <BadgeCheck className="h-3.5 w-3.5 text-[var(--jd-bg-green)]" />
              Verified Services · Events · Reselling · Referrals
            </span>
            <h1 className="font-jd mt-4 text-[30px] font-bold leading-[38px] tracking-tight text-[var(--jd-text-timer-countdown)] sm:text-[38px] sm:leading-[46px]">
              How would you like to visit Lead Orbit?
            </h1>
            <p className="font-uc mx-auto mt-3 max-w-xl text-[16px] leading-[24px] text-[var(--uc-color-2)]">
              Choose your path before entering. One global platform for verified services,
              networking events, authorized software reselling, and tracked referrals.
            </p>
          </div>

          <div className="mt-9 grid w-full gap-6 sm:grid-cols-2">
            {/* Service Seeker Card */}
            <button
              type="button"
              onClick={handleSeekerEntry}
              className="font-uc group flex flex-col justify-between overflow-hidden rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] text-left shadow-[var(--jd-shadow-sm)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--jd-bg-dc-primary)] hover:shadow-lg"
            >
              <div className="h-1.5 w-full bg-[var(--jd-bg-dc-primary)]" />
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-[var(--jd-bg-light-blues)] text-[var(--jd-bg-dc-primary)]">
                      <Search className="h-6 w-6" />
                    </div>
                    <span className="rounded-[200px] bg-[var(--jd-bg-light-blues)] px-3 py-1 text-[11px] font-bold text-[var(--jd-bg-dc-primary-hover)]">
                      Free to browse
                    </span>
                  </div>
                  <h2 className="mt-4 text-[21px] font-bold text-[var(--uc-color-1)]">
                    Looking for a service
                  </h2>
                  <p className="mt-2 text-[14px] leading-[21px] text-[var(--uc-color-2)]">
                    Browse listed businesses, events, software resale offers, and referrals freely.
                    Sign in only when you want to book an appointment, call, or connect.
                  </p>
                  <ul className="mt-4 space-y-1.5 text-[13px] text-[var(--jd-color-414e5a)]">
                    <li className="flex items-center gap-2">
                      <BadgeCheck className="h-4 w-4 shrink-0 text-[var(--jd-bg-dc-primary)]" />
                      <span>Search by keyword, city &amp; verified reviews</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <BadgeCheck className="h-4 w-4 shrink-0 text-[var(--jd-bg-dc-primary)]" />
                      <span>Instant event tickets &amp; direct provider connect</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 flex w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--jd-bg-dc-primary)] px-4 py-2.5 text-[14px] font-bold text-[var(--uc-color-8)] transition-colors group-hover:bg-[var(--jd-bg-dc-primary-hover)]">
                  <span>Enter as a Service Seeker</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </button>

            {/* Service Provider Card */}
            <button
              type="button"
              onClick={handleProviderEntry}
              className="font-uc group flex flex-col justify-between overflow-hidden rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] text-left shadow-[var(--jd-shadow-sm)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--uc-color-3)] hover:shadow-lg"
            >
              <div className="h-1.5 w-full bg-[var(--uc-color-3)]" />
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]">
                      <Briefcase className="h-6 w-6" />
                    </div>
                    <span className="rounded-[200px] bg-[var(--jd-bg-blog-card-3)] px-3 py-1 text-[11px] font-bold text-[var(--uc-color-3)]">
                      For Businesses
                    </span>
                  </div>
                  <h2 className="mt-4 text-[21px] font-bold text-[var(--uc-color-1)]">
                    Visit as a Service Provider
                  </h2>
                  <p className="mt-2 text-[14px] leading-[21px] text-[var(--uc-color-2)]">
                    {user
                      ? "Go directly to your Provider Dashboard to list your business, services, pricing, and contact details."
                      : "Sign in or create an account to list your business, upload service photos, set pricing, and receive leads."}
                  </p>
                  <ul className="mt-4 space-y-1.5 text-[13px] text-[var(--jd-color-414e5a)]">
                    <li className="flex items-center gap-2">
                      <BadgeCheck className="h-4 w-4 shrink-0 text-[var(--uc-color-3)]" />
                      <span>Rank higher with keywords, hours &amp; reviews</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <BadgeCheck className="h-4 w-4 shrink-0 text-[var(--uc-color-3)]" />
                      <span>Receive instant email alerts for every booking</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 flex w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2.5 text-[14px] font-bold text-[var(--uc-color-8)] transition-opacity group-hover:opacity-95">
                  <span>
                    {user ? "Go to Provider Dashboard" : "Sign in & List Business"}
                  </span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </button>
          </div>
        </main>

        {!lockedPart && !lockedSector && <ExploreShowcaseSections />}

      <SiteFooter />

        <AuthModal
          open={authOpen}
          defaultRole={authIntent === "PROVIDER_FLOW" ? "PROVIDER" : "SEEKER"}
          subtitle={
            authIntent === "PROVIDER_FLOW"
              ? "Sign in or create a provider account to list your business, services, and contact details."
              : undefined
          }
          onClose={() => {
            setAuthOpen(false);
            setPendingAction(null);
            setAuthIntent("DEFAULT");
          }}
          onSuccess={(loggedInUser) => {
            setUser(loggedInUser);
            setAuthIntent("DEFAULT");
            if (loggedInUser.isAdmin) {
              router.push("/admin");
              return;
            }
            if (loggedInUser.role === "PROVIDER") {
              router.push("/dashboard");
              return;
            }
            router.push("/explore");
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--uc-color-8)] pb-16 sm:pb-0">
      {/* Header — Justdial discovery navigation */}
      <header className="font-jd sticky top-0 z-30 border-b border-[var(--uc-color-7)] bg-[var(--uc-color-8)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={user ? "/explore" : "/"}
              className="flex items-center gap-2 text-[20px] font-bold tracking-tight text-[var(--jd-text-timer-countdown)]"
            >
              <img
                src="/lead-orbit-logo.jpg"
                alt="Lead Orbit logo"
                className="h-8 w-8 rounded-[5px] object-contain"
              />
              <span>Lead Orbit</span>
            </Link>
            <span className="hidden rounded-[4px] bg-[var(--jd-bg-light-blues)] px-2 py-0.5 text-[12px] font-medium text-[var(--jd-color-414e5a)] sm:inline-block">
              Global · B2B & B2C
            </span>
          </div>

          <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-2 sm:gap-3">
            <select
              aria-label="Filter by country"
              value={market}
              onChange={(e) => setMarket(e.target.value)}
              className="max-w-[135px] truncate rounded-[5px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] px-2.5 py-1.5 text-[13px] font-semibold text-[var(--jd-color-414e5a)] sm:max-w-none"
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
                className="rounded-[5px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-1.5 text-[14px] font-semibold text-[var(--jd-color-414e5a)] transition-colors hover:bg-[var(--jd-bg-hover)]"
              >
                {user.role === "SEEKER" ? "My Bookings & Profile" : "Provider Dashboard"}
              </Link>
            )}

            {!lockedPart && !lockedSector && !user && (
              <Link
                href="/"
                className="rounded-[5px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-1.5 text-[13px] font-semibold text-[var(--uc-color-2)] hover:bg-[var(--jd-bg-hover)]"
              >
                Switch role
              </Link>
            )}

            {user ? (
              <UserProfileMenu user={user} onLogout={handleLogout} />
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-[5px] bg-[var(--jd-bg-dc-primary)] px-4 py-1.5 text-[14px] font-semibold text-[var(--uc-color-8)] transition-colors hover:bg-[var(--jd-bg-dc-primary-hover)]"
              >
                Sign in
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Search — Tailored per isolated section/sector or full platform */}
      <section
        className="font-jd border-b border-[var(--uc-color-7)] py-8 sm:py-10"
        style={{
          backgroundColor: lockedSector
            ? lockedSector.accentBg
            : lockedPart === "NETWORKING"
            ? "var(--jd-bg-blog-card-2)"
            : lockedPart === "RESELLING"
            ? "var(--jd-bg-blog-card-3)"
            : lockedPart === "REFER"
            ? "var(--jd-bg-avatar-odd)"
            : "var(--jd-bg-light-blues)",
        }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {(lockedPart || lockedSector) && (
            <div className="mb-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-1 text-[13px] font-semibold text-[var(--jd-color-414e5a)] hover:bg-[var(--jd-bg-hover)]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>All sections & sectors</span>
              </Link>
            </div>
          )}

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-[200px] border border-[var(--uc-color-5)]/60 bg-[var(--uc-color-8)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--jd-text-timer-countdown)] shadow-xs">
                <BadgeCheck className="h-3.5 w-3.5 text-[var(--jd-bg-green)]" />
                {lockedSector
                  ? `${lockedSector.audience} · Verified Sector`
                  : lockedPart
                    ? "Verified Platform Section"
                    : "Global B2B & B2C Marketplace"}
              </span>
              <h1 className="mt-3 text-[28px] font-bold leading-[36px] tracking-tight text-[var(--jd-text-timer-countdown)] sm:text-[34px] sm:leading-[42px]">
                {lockedSector
                  ? `${lockedSector.name} — Services & Referrals`
                  : lockedPart === "LEAD_GEN"
                  ? "Service Providers & Lead Generation"
                  : lockedPart === "NETWORKING"
                  ? "Networking Events & Summits"
                  : lockedPart === "RESELLING"
                  ? "Software & Services Reselling"
                  : lockedPart === "REFER"
                  ? "Tracked Referrals & Requirement Passing"
                  : "Find the right business, event, software reseller, or referral partner"}
              </h1>
              <p className="mt-2 text-[15px] leading-[23px] text-[var(--jd-color-414e5a)] sm:text-[16px]">
                {lockedSector
                  ? lockedSector.tagline
                  : lockedPart === "LEAD_GEN"
                  ? "Verified B2B & B2C providers. Browse freely; sign in only to book an appointment, call, or connect."
                  : lockedPart === "NETWORKING"
                  ? "Online, offline, and hybrid events across global markets with instant in-platform ticket registration."
                  : lockedPart === "RESELLING"
                  ? "Authorized software and service resale offers with transparent maker attribution and partner margins."
                  : lockedPart === "REFER"
                  ? "Pass requirements onward to someone who can deliver, with tracked hops and reward attribution."
                  : "Browse businesses and services freely—sign in only when you want to book an appointment, call, or list your own business."}
              </p>

              {!shouldShowListings && (
                <div className="mt-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllOnHome(true);
                        void runSearch();
                      }}
                      className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--jd-bg-dc-primary)] px-5 py-3 text-[15px] font-semibold text-[var(--uc-color-8)] shadow-[var(--jd-shadow-sm)] transition-all duration-200 hover:bg-[var(--jd-bg-dc-primary-hover)] active:scale-[0.98]"
                    >
                      <span>Browse Popular Listings</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleProviderEntry}
                      className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--uc-color-3)] underline decoration-[var(--uc-color-5)] underline-offset-4 transition-colors hover:text-[var(--jd-text-timer-countdown)]"
                    >
                      <Briefcase className="h-4 w-4" />
                      <span>{user ? "Go to Provider Dashboard" : "List your business →"}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-medium text-[var(--jd-color-667281)]">
                    <span className="inline-flex items-center gap-1.5">
                      <BadgeCheck className="h-3.5 w-3.5 text-[var(--jd-bg-green)]" />
                      Verified booking reviews
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BadgeCheck className="h-3.5 w-3.5 text-[var(--jd-bg-dc-primary)]" />
                      Direct call &amp; appointment booking
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BadgeCheck className="h-3.5 w-3.5 text-[var(--uc-color-3)]" />
                      Global B2B &amp; B2C network
                    </span>
                  </div>
                </div>
              )}
            </div>

            {!shouldShowListings ? (
              <div className="hidden w-full max-w-sm shrink-0 rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-4 shadow-[var(--jd-shadow-sm)] md:block">
                <div className="mb-3 flex items-center justify-between border-b border-[var(--uc-color-7)] pb-2.5">
                  <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--jd-text-timer-countdown)]">
                    4 Growth Pillars
                  </span>
                  <span className="rounded-[200px] bg-[var(--jd-bg-light-blues)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--jd-bg-dc-primary-hover)]">
                    One Platform
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/services/lead-generation"
                    className="group flex flex-col justify-between rounded-[8px] border border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)]/50 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--uc-color-3)] hover:bg-[var(--uc-color-8)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]">
                        <Briefcase className="h-4 w-4" />
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--uc-color-4)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--uc-color-3)]" />
                    </div>
                    <div className="mt-2.5">
                      <p className="text-[13px] font-bold text-[var(--uc-color-1)]">Lead Gen</p>
                      <p className="text-[11px] text-[var(--uc-color-4)]">Verified providers</p>
                    </div>
                  </Link>
                  <Link
                    href="/services/networking-events"
                    className="group flex flex-col justify-between rounded-[8px] border border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)]/50 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--jd-bg-dc-primary)] hover:bg-[var(--uc-color-8)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[var(--jd-bg-light-blues)] text-[var(--jd-bg-dc-primary)]">
                        <Calendar className="h-4 w-4" />
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--uc-color-4)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--jd-bg-dc-primary)]" />
                    </div>
                    <div className="mt-2.5">
                      <p className="text-[13px] font-bold text-[var(--uc-color-1)]">Networking</p>
                      <p className="text-[11px] text-[var(--uc-color-4)]">Live &amp; summits</p>
                    </div>
                  </Link>
                  <Link
                    href="/services/reselling"
                    className="group flex flex-col justify-between rounded-[8px] border border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)]/50 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--jdh-accent-burnt)] hover:bg-[var(--uc-color-8)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[var(--jd-bg-avatar-odd)] text-[var(--jdh-accent-burnt)]">
                        <Package className="h-4 w-4" />
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--uc-color-4)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--jdh-accent-burnt)]" />
                    </div>
                    <div className="mt-2.5">
                      <p className="text-[13px] font-bold text-[var(--uc-color-1)]">Reselling</p>
                      <p className="text-[11px] text-[var(--uc-color-4)]">Partner margins</p>
                    </div>
                  </Link>
                  <Link
                    href="/services/referrals"
                    className="group flex flex-col justify-between rounded-[8px] border border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)]/50 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--jd-bg-green)] hover:bg-[var(--uc-color-8)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#ECFDF3] text-[var(--jd-bg-green)]">
                        <GitBranch className="h-4 w-4" />
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--uc-color-4)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--jd-bg-green)]" />
                    </div>
                    <div className="mt-2.5">
                      <p className="text-[13px] font-bold text-[var(--uc-color-1)]">Referrals</p>
                      <p className="text-[11px] text-[var(--uc-color-4)]">Tracked rewards</p>
                    </div>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="hidden w-80 shrink-0 overflow-hidden rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] shadow-md md:block lg:w-96">
                <div className="relative h-44 w-full overflow-hidden">
                  <img
                    src={
                      (() => {
                        const activeHeroSlug = lockedSector
                          ? lockedSector.slug
                          : lockedPart === "LEAD_GEN"
                            ? "lead-generation"
                            : lockedPart === "NETWORKING"
                              ? "networking-events"
                              : lockedPart === "RESELLING"
                                ? "reselling"
                                : lockedPart === "REFER"
                                  ? "referrals"
                                  : null;
                        const customHero = activeHeroSlug
                          ? categoryTiles.find((c) => c.slug === activeHeroSlug)?.heroImageUrl
                          : null;
                        if (customHero) return customHero;
                        return lockedSector
                          ? getListingCardImage(lockedSector.name)
                          : lockedPart === "RESELLING"
                            ? "/cards/reselling.jpg"
                            : lockedPart === "REFER"
                              ? "/cards/referrals.jpg"
                              : lockedPart === "NETWORKING"
                                ? "/events/tech-summit.jpg"
                                : "/cards/it-software.jpg";
                      })()
                    }
                    alt={lockedSector?.name ?? lockedPart ?? "Lead Orbit Marketplace"}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute left-3 top-3">
                    <span className="inline-flex items-center gap-1 rounded-[200px] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--jd-text-timer-countdown)] shadow-xs">
                      <BadgeCheck className="h-3.5 w-3.5 text-[var(--jd-bg-green)]" />
                      {lockedSector
                        ? lockedSector.name
                        : lockedPart === "RESELLING"
                          ? "Partner Reselling"
                          : lockedPart === "REFER"
                            ? "Multi-Hop Referrals"
                            : "Verified Providers"}
                    </span>
                  </div>
                  <div className="absolute inset-x-3 bottom-3 flex items-end justify-between text-white">
                    <div>
                      <p className="text-[20px] font-bold leading-[24px]">
                        {results.counts.total} Active {results.counts.total === 1 ? "Listing" : "Listings"}
                      </p>
                      <p className="text-[12px] text-white/85">
                        {lockedPart === "RESELLING"
                          ? "Maker-attributed partner deals"
                          : lockedPart === "REFER"
                            ? "Tracked rewards & hop chains"
                            : "GMB-ranked · Verified booking reviews"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {shouldShowListings && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runSearch();
              }}
              className="mt-6 flex flex-col gap-3 rounded-[10px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-3 shadow-[var(--jd-shadow-sm)] md:flex-row md:items-center"
            >
              <div className="flex flex-1 items-center gap-2 border-b border-[var(--uc-color-7)] pb-2 md:border-b-0 md:border-r md:pb-0 md:pr-3">
                <Search className="h-5 w-5 shrink-0 text-[var(--jd-color-667281)]" />
                <input
                  id="lead-orbit-search-input"
                  type="text"
                  aria-label="Search services, events, resale offers, or referrals"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search service, keyword, software, or event (e.g. office interior design, hubspot)"
                  className="w-full bg-transparent text-[15px] text-[var(--uc-color-1)] placeholder:text-[var(--jd-color-dadce0)] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 md:w-80">
                <MapPin className="h-5 w-5 shrink-0 text-[var(--jd-color-667281)]" />
                <input
                  type="text"
                  aria-label="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City (e.g. Pune, Mumbai, Austin)"
                  className="w-full bg-transparent text-[15px] text-[var(--uc-color-1)] placeholder:text-[var(--jd-color-dadce0)] focus:outline-none"
                />
                {location && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocation("");
                      void runSearch({ loc: "" });
                    }}
                    title="Clear city"
                    className="shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold text-[var(--uc-color-4)] hover:bg-[var(--jd-bg-hover)] hover:text-[var(--uc-color-1)]"
                  >
                    ✕
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleUseLiveLocation()}
                  disabled={locating}
                  title="Use my live location"
                  className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] px-2 py-1 text-[11px] font-semibold text-[var(--jd-text-timer-countdown)] transition-colors hover:border-[var(--jd-bg-dc-primary)] disabled:opacity-50"
                >
                  <LocateFixed className="h-3.5 w-3.5 text-[var(--jd-bg-dc-primary)]" />
                  <span>{locating ? "..." : "Live"}</span>
                </button>
              </div>

              <button
                type="submit"
                className="rounded-[7px] bg-[var(--jd-bg-dc-primary)] px-6 py-2.5 text-[15px] font-semibold text-[var(--uc-color-8)] transition-colors hover:bg-[var(--jd-bg-dc-primary-hover)]"
              >
                Search
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Main Content — Clean Justdial Icon-Tile Category Grid */}
      <div className="bg-[var(--jdh-bg-page)]">
      <main className="font-jdh mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!lockedPart && !lockedSector && !shouldShowListings && (
          <div className="mb-8 rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] p-4 sm:p-8">
            <h2 className="text-[18px] font-bold text-[var(--jdh-text-primary)]">
              Explore categories & sections
            </h2>
            <div className="mt-5 grid grid-cols-3 gap-x-3 gap-y-5 sm:mt-6 sm:grid-cols-5 sm:gap-x-4 sm:gap-y-7 lg:grid-cols-10">
              {categoryTiles.map((cat) => (
                <Link
                  key={cat.id}
                  href={cat.href}
                  className="group flex flex-col items-center text-center"
                >
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[12px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] p-1 transition-shadow group-hover:shadow-[var(--jdh-shadow-sm)] sm:h-[72px] sm:w-[72px]">
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="h-12 w-12 object-contain sm:h-14 sm:w-14"
                    />
                  </div>
                  <span className="mt-2 text-[12px] font-medium leading-[16px] text-[var(--jdh-text-primary)]">
                    {cat.name}
                  </span>
                </Link>
              ))}

              {/* Browse All Toggle Tile */}
              <button
                type="button"
                onClick={() => setShowAllOnHome((prev) => !prev)}
                className="group flex flex-col items-center text-center"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-[12px] border border-[var(--jdh-border-dark)] bg-[var(--jdh-bg-card)] transition-shadow group-hover:shadow-[var(--jdh-shadow-sm)] sm:h-[72px] sm:w-[72px]">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--jdh-accent-blue)] text-[var(--jdh-bg-card)]">
                    <LayoutGrid className="h-5 w-5" />
                  </span>
                </div>
                <span className="mt-2 text-[12px] font-medium leading-[16px] text-[var(--jdh-text-primary)]">
                  {showAllOnHome ? "Hide All" : "Popular Listings"}
                </span>
              </button>
            </div>
          </div>
        )}

        {!shouldShowListings ? null : (
        <>

        <div className="space-y-3 rounded-[10px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-4 py-3.5 shadow-[var(--jd-shadow-sm)]">
          {/* Four equal parts + All (hidden when locked to one part) */}
          {!lockedPart && (
            <div
              role="tablist"
              aria-label="Platform capabilities"
              className="flex flex-wrap gap-2 border-b border-[var(--uc-color-7)] pb-3"
            >
              {(
                [
                  { id: "ALL", label: `All (${results.counts.total})` },
                  {
                    id: "LEAD_GEN",
                    label: `Lead generation (${
                      results.counts.listings +
                      (results.counts.directoryBusinesses ?? 0)
                    })`,
                  },
                  { id: "NETWORKING", label: `Networking events (${results.counts.events})` },
                  { id: "RESELLING", label: `Reselling (${results.counts.resales})` },
                  { id: "REFER", label: `Referrals (${results.counts.referrals})` },
                ] as { id: PartTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={part === t.id}
                  type="button"
                  onClick={() => setPart(t.id)}
                  className={`rounded-[200px] px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200 ${
                    part === t.id
                      ? "bg-[var(--uc-color-3)] text-[var(--uc-color-8)] shadow-sm"
                      : "border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] text-[var(--uc-color-2)] hover:bg-[var(--jd-bg-hover)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              {!lockedPart && !lockedSector && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAllOnHome(false);
                    setQuery("");
                  }}
                  className="inline-flex items-center gap-1 rounded-[200px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-1 text-[12px] font-semibold text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-hover)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Categories</span>
                </button>
              )}
              <span className="rounded-[200px] bg-[var(--jd-bg-light-blues)] px-3.5 py-1 text-[13px] font-bold text-[var(--jd-text-timer-countdown)]">
                {results.counts.total} {results.counts.total === 1 ? "result" : "results"}
              </span>
              <span className="text-[13px] text-[var(--uc-color-4)]">
                Ranked by relevance, proximity &amp; verified reviews
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {(availableAreas.length > 0 || area) && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
                    Area
                  </span>
                  <select
                    aria-label="Filter by neighborhood or area"
                    value={area}
                    onChange={(e) => {
                      const nextArea = e.target.value;
                      setArea(nextArea);
                      void runSearch({ ar: nextArea });
                    }}
                    className="rounded-[200px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] px-3 py-1.5 text-[12px] font-semibold text-[var(--jd-text-timer-countdown)] focus:border-[var(--uc-color-3)] focus:outline-none focus:ring-2 focus:ring-[var(--uc-color-5)]/40"
                  >
                    <option value="">All areas in {location || "city"}</option>
                    {availableAreas.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
                  Rank by
                </span>
                <select
                  aria-label="Rank results by requirement priority"
                  value={priority}
                  onChange={(e) => {
                    const next = e.target.value as "BALANCED" | "NEAR_ME" | "TOP_RATED" | "FASTEST";
                    setPriority(next);
                    void runSearch({ pr: next });
                  }}
                  className="rounded-[200px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] px-3 py-1.5 text-[12px] font-semibold text-[var(--jd-text-timer-countdown)] focus:border-[var(--uc-color-3)] focus:outline-none focus:ring-2 focus:ring-[var(--uc-color-5)]/40"
                >
                  <option value="BALANCED">Best Match (GMB Balanced)</option>
                  <option value="NEAR_ME">Closest Location</option>
                  <option value="TOP_RATED">Top Rated &amp; Verified</option>
                  <option value="FASTEST">Fastest Response</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
                  Audience
                </span>
                <div className="inline-flex rounded-[200px] bg-[var(--uc-color-7)] p-1">
                  {(["ALL", "B2B", "B2C"] as AudienceFilter[]).map((aud) => (
                    <button
                      key={aud}
                      type="button"
                      onClick={() => setAudience(aud)}
                      className={`rounded-[200px] px-3 py-1 text-[12px] font-semibold transition-all duration-200 ${
                        audience === aud
                          ? "bg-[var(--uc-color-8)] text-[var(--jd-bg-dc-primary-hover)] shadow-sm"
                          : "text-[var(--uc-color-2)] hover:text-[var(--uc-color-1)]"
                      }`}
                    >
                      {aud === "ALL" ? "All" : aud}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-[8px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-4 text-[14px] text-[var(--color-error)]"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-[8px] border border-[var(--uc-color-7)] bg-[var(--jd-bg-shimmer-highlight)] p-5"
              />
            ))}
          </div>
        ) : results.counts.total === 0 ? (
          <div className="mt-8 rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] p-8 text-center">
            <p className="text-[18px] font-semibold text-[var(--uc-color-1)]">
              No matching listings, events, resale offers, or referrals found
            </p>
            <p className="mt-1 text-[14px] text-[var(--uc-color-4)]">
              Try clearing your location filter or searching with broader keywords.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setLocation("");
                setPart("ALL");
                setMarket("ALL");
                setAudience("ALL");
                setArea("");
                void runSearch({ q: "", loc: "", ar: "", p: "ALL", m: "ALL", a: "ALL" });
              }}
              className="mt-4 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2 text-[14px] font-semibold text-[var(--uc-color-8)]"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="font-jdh mt-6 space-y-10">
            {/* Featured Spotlight (Display Classified) */}
            {results.listings.some((l) => l.isFeatured) && (
              <section
                aria-labelledby="section-featured-spotlight"
                className="rounded-[12px] border border-[var(--jdh-accent-orange)]/35 bg-gradient-to-r from-[#FFF7F3] via-[var(--jdh-bg-card)] to-[#F4F8FF] p-5 shadow-xs"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-[200px] bg-[var(--jdh-accent-orange)] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Sparkles className="h-3 w-3" />
                      Display Classified
                    </span>
                    <h2
                      id="section-featured-spotlight"
                      className="text-[17px] font-bold text-[var(--jdh-text-primary)]"
                    >
                      Featured Partners &amp; Spotlight Businesses
                    </h2>
                  </div>
                  <span className="text-[12px] font-medium text-[var(--jdh-text-secondary)]">
                    Admin-verified spotlight listings
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {results.listings
                    .filter((l) => l.isFeatured)
                    .slice(0, 3)
                    .map((item) => (
                      <Link
                        key={`featured-${item.id}`}
                        href={`/business/${item.slug || item.id}`}
                        className="group flex items-center gap-3.5 rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-3.5 transition-all hover:border-[var(--jdh-accent-orange)] hover:shadow-sm"
                      >
                        <img
                          src={getListingCardImage(item.segment, item.imageUrl)}
                          alt={item.companyName}
                          className="h-16 w-20 shrink-0 rounded-[8px] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[14px] font-bold text-[var(--jdh-text-primary)] group-hover:text-[var(--jdh-accent-blue-dark)]">
                              {item.companyName}
                            </span>
                            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[var(--jdh-accent-green)]" />
                          </div>
                          <p className="truncate text-[12px] font-medium text-[var(--jdh-text-body)]">
                            {item.title}
                          </p>
                          <p className="mt-1 text-[11px] font-semibold text-[var(--jdh-accent-orange)]">
                            {item.city} · {item.priceRange} →
                          </p>
                        </div>
                      </Link>
                    ))}
                </div>
              </section>
            )}

            {/* 1. Lead Generation — Justdial E-Commerce Trust-First Card */}
            {results.listings.length > 0 && (
              <section aria-labelledby="section-lead-gen">
                <div className="mb-4 flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-[var(--jdh-accent-blue-dark)]" />
                  <h2
                    id="section-lead-gen"
                    className="text-[20px] font-bold leading-[27px] text-[var(--jdh-text-primary)]"
                  >
                    Service providers & lead generation
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {results.listings.map((item) => (
                    <article
                      key={item.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--jdh-shadow-sm)]"
                    >
                      <div>
                        {/* Visual Card Header with Cover Image & Trust Signals */}
                        <div className="relative h-44 w-full overflow-hidden rounded-t-[10px] bg-[var(--jdh-surface-muted)]">
                          <img
                            src={getListingCardImage(item.segment, item.imageUrl)}
                            alt={`${item.title} — ${item.companyName}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-[4px] bg-[var(--jdh-bg-card)]/95 px-2.5 py-1 text-[11px] font-bold text-[var(--jdh-accent-blue-dark)] shadow-sm">
                                {item.segment} · {item.audience}
                              </span>
                              {item.isFeatured && (
                                <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--jdh-accent-orange)] px-2 py-1 text-[11px] font-bold text-white shadow-sm">
                                  <Sparkles className="h-3 w-3" />
                                  Featured
                                </span>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--jdh-accent-green)] px-2 py-0.5 text-[12px] font-bold text-[var(--jdh-bg-card)] shadow-sm">
                              {item.isVerified && <BadgeCheck className="h-3.5 w-3.5" />}
                              {item.reviewCount > 0
                                ? `${item.rating.toFixed(1)} (${item.reviewCount})`
                                : item.isVerified
                                  ? "Verified · New"
                                  : "New"}
                            </span>
                          </div>
                          <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-[12px] font-semibold text-white">
                            <span>
                              {item.city} ({item.market})
                              {item.businessHours ? ` · ${item.businessHours}` : ""}
                            </span>
                            <span className="rounded-[4px] bg-black/45 px-2 py-0.5 text-[11px]">
                              {item.responseTime}
                            </span>
                          </div>
                        </div>

                        <div className="p-5">
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/business/${item.slug || item.id}`} className="group/title block min-w-0">
                              <h3 className="text-[17px] font-bold leading-[22px] text-[var(--jdh-text-primary)] group-hover/title:text-[var(--jdh-accent-blue-dark)] group-hover/title:underline">
                                {item.title}
                              </h3>
                            </Link>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                title={savedIds.has(item.id) ? "Remove saved service" : "Save service"}
                                onClick={() => void toggleBookmark("SAVED_SERVICE", item.id)}
                                className={`rounded-[6px] p-1.5 transition-colors ${
                                  savedIds.has(item.id)
                                    ? "bg-[#F5F1FF] text-[var(--uc-color-3)]"
                                    : "text-[var(--jdh-text-secondary)] hover:bg-[var(--jdh-surface-muted)]"
                                }`}
                              >
                                <Bookmark className={`h-4 w-4 ${savedIds.has(item.id) ? "fill-current" : ""}`} />
                              </button>
                              <button
                                type="button"
                                title={favoriteIds.has(item.ownerId) ? "Unfavorite business" : "Favorite business"}
                                onClick={() => void toggleBookmark("FAVORITE_BUSINESS", item.ownerId)}
                                className={`rounded-[6px] p-1.5 transition-colors ${
                                  favoriteIds.has(item.ownerId)
                                    ? "bg-[#FFF1F3] text-[var(--bms-accent)]"
                                    : "text-[var(--jdh-text-secondary)] hover:bg-[var(--jdh-surface-muted)]"
                                }`}
                              >
                                <Heart className={`h-4 w-4 ${favoriteIds.has(item.ownerId) ? "fill-current" : ""}`} />
                              </button>
                            </div>
                          </div>
                          <Link
                            href={`/provider/${item.owner.slug || item.ownerId}`}
                            className="mt-0.5 inline-block text-[14px] font-semibold text-[var(--jdh-accent-blue-dark)] hover:underline"
                          >
                            {item.companyName}
                          </Link>
                          <p className="mt-2 line-clamp-3 text-[14px] leading-[21px] text-[var(--jdh-text-body)]">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-[var(--jdh-border-subtle)] px-5 py-4">
                        {item._rankBreakdown && (
                          <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="rounded-[4px] bg-[var(--jdh-surface-blue)] px-1.5 py-0.5 font-bold text-[var(--jdh-accent-blue-dark)]">
                              Rank {item._rankBreakdown.total}/100
                            </span>
                            <span className="text-[var(--jdh-text-muted)]">
                              Relevance {item._rankBreakdown.relevance} · Proximity{" "}
                              {item._rankBreakdown.distance} · Prominence{" "}
                              {item._rankBreakdown.prominence}
                            </span>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[15px] font-bold text-[var(--jdh-text-primary)]">
                            {item.priceRange}
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {item.warrantyBadge && (
                              <span className="rounded-[4px] bg-[#EEFBF0] px-2 py-0.5 text-[10px] font-bold text-[var(--jdh-accent-green)]">
                                {item.warrantyBadge}
                              </span>
                            )}
                            {(() => {
                              if (!item.packagesJson) return null;
                              try {
                                const arr = JSON.parse(item.packagesJson);
                                if (Array.isArray(arr) && arr.length > 0) {
                                  return (
                                    <span className="rounded-[4px] bg-[#F5F1FF] px-2 py-0.5 text-[10px] font-bold text-[var(--uc-color-3)]">
                                      {arr.length} {arr.length === 1 ? "package" : "packages"}
                                    </span>
                                  );
                                }
                              } catch {
                                return null;
                              }
                              return null;
                            })()}
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleActionClick({ type: "ENQUIRY", item })}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[var(--jdh-accent-blue)] px-3.5 py-2.5 text-[13px] font-semibold text-[var(--jdh-bg-card)] transition-colors hover:bg-[var(--jdh-accent-blue-dark)]"
                          >
                            <span>
                              {user ? "Book / Connect" : "Sign in to book"}
                            </span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                          <Link
                            href={`/business/${item.slug || item.id}`}
                            className="shrink-0 rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] px-3 py-2.5 text-[13px] font-semibold text-[var(--jdh-text-primary)] hover:bg-[var(--jdh-surface-muted)]"
                          >
                            View page
                          </Link>
                          <button
                            type="button"
                            title="Copy shareable service link"
                            onClick={() => void copyShareLink(item.id, `/business/${item.slug || item.id}`)}
                            className="shrink-0 rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] px-2.5 py-2.5 text-[13px] font-semibold text-[var(--jdh-accent-blue-dark)] hover:bg-[var(--jdh-surface-blue)]"
                          >
                            {copiedShareId === item.id ? (
                              <Check className="h-4 w-4 text-[var(--jdh-accent-green)]" />
                            ) : (
                              <Share2 className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 1b. Free OpenStreetMap Local Business Directory (Unclaimed) */}
            {(results.directoryBusinesses?.length ?? 0) > 0 && (
              <section aria-labelledby="section-osm-directory">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-[var(--jdh-accent-blue)]" />
                    <h2
                      id="section-osm-directory"
                      className="text-[20px] font-bold leading-[27px] text-[var(--jdh-text-primary)]"
                    >
                      Local business directory
                    </h2>
                    <span className="rounded-full bg-[var(--jdh-surface-blue)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--jdh-accent-blue-dark)]">
                      {results.directoryBusinesses?.length ?? 0} listings
                    </span>
                  </div>
                  <a
                    href="https://www.openstreetmap.org/copyright"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--jdh-text-secondary)] hover:text-[var(--jdh-text-primary)]"
                  >
                    <span>© OpenStreetMap contributors</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {(results.directoryBusinesses ?? []).map((dir) => (
                    <article
                      key={dir.id}
                      className="flex flex-col justify-between rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] p-5 transition-all hover:-translate-y-0.5 hover:shadow-[var(--jdh-shadow-sm)]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-[4px] bg-[var(--jdh-surface-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--jdh-text-secondary)]">
                            {dir.subCategory || dir.categorySlug}
                          </span>
                          <span className="rounded-[4px] border border-[var(--jdh-border-light)] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-bold text-[var(--jdh-text-muted)]">
                            Unclaimed · {dir.source}
                          </span>
                        </div>
                        <h3 className="mt-2.5 text-[16px] font-bold text-[var(--jdh-text-primary)]">
                          {dir.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[var(--jdh-text-secondary)]">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--jdh-accent-blue)]" />
                          <span>
                            {[dir.area, dir.city, dir.market].filter(Boolean).join(", ")}
                          </span>
                        </p>
                        {dir.address && (
                          <p className="mt-1 line-clamp-2 text-[12px] text-[var(--jdh-text-muted)]">
                            {dir.address}
                          </p>
                        )}
                        {dir.openingHours && (
                          <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[var(--jdh-accent-green)]">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span className="truncate">{dir.openingHours}</span>
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
                          {dir.phone && (
                            <a
                              href={`tel:${dir.phone}`}
                              className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--jdh-surface-muted)] px-2.5 py-1 font-semibold text-[var(--jdh-text-primary)] hover:bg-[var(--jdh-surface-blue)]"
                            >
                              <Phone className="h-3 w-3" />
                              <span>{dir.phone}</span>
                            </a>
                          )}
                          {dir.website && (
                            <a
                              href={dir.website}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--jdh-border-light)] px-2.5 py-1 font-semibold text-[var(--jdh-accent-blue-dark)] hover:bg-[var(--jdh-surface-blue)]"
                            >
                              <Globe className="h-3 w-3" />
                              <span>Website</span>
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--jdh-border-subtle)] pt-3">
                        {dir.phone || dir.email ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (!user) {
                                setAuthIntent("DEFAULT");
                                setAuthOpen(true);
                                return;
                              }
                              setDirFeedback(null);
                              setDirectoryQuoteTarget(dir);
                            }}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[var(--jdh-accent-blue)] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)]"
                          >
                            <span>{user ? "Request Quote" : "Sign in to Quote"}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <span className="flex-1 text-[11px] font-medium text-[var(--jdh-text-muted)]">
                            No phone/email listed yet
                          </span>
                        )}
                        <Link
                          href={`/claim/${dir.id}`}
                          className="shrink-0 rounded-[6px] border border-[var(--uc-color-3)]/30 bg-[#F5F1FF] px-3 py-2 text-[12px] font-semibold text-[var(--uc-color-3)] hover:bg-[#EBE3FF]"
                        >
                          Claim Business
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 2. Networking Events */}
            {results.events.length > 0 && (
              <section aria-labelledby="section-networking">
                <div className="mb-4 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-[var(--jdh-accent-blue)]" />
                  <h2
                    id="section-networking"
                    className="text-[20px] font-bold leading-[27px] text-[var(--jdh-text-primary)]"
                  >
                    Networking events
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {results.events.map((ev) => {
                    const pct = Math.min(
                      100,
                      Math.round((ev._count.registrations / Math.max(1, ev.capacity)) * 100)
                    );
                    return (
                      <article
                        key={ev.id}
                        className="group flex flex-col justify-between overflow-hidden rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--jdh-shadow-sm)]"
                      >
                        <div>
                          <div className="relative h-40 w-full overflow-hidden rounded-t-[10px] bg-[var(--jdh-surface-muted)]">
                            <img
                              src={getEventCardImage(ev.category)}
                              alt={ev.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                            <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                              <span className="rounded-[4px] bg-[var(--jdh-bg-card)]/95 px-2.5 py-1 text-[11px] font-bold text-[var(--jdh-accent-blue-dark)] shadow-sm">
                                {ev.mode} · {ev.category}
                              </span>
                              <span className="rounded-[4px] bg-[var(--jdh-bg-card)]/95 px-2 py-0.5 text-[11px] font-bold text-[var(--jdh-text-primary)] shadow-sm">
                                {formatEventDate(ev.startAt)}
                              </span>
                            </div>
                          </div>
                          <div className="p-5">
                            <h3 className="text-[17px] font-bold leading-[22px] text-[var(--jdh-text-primary)]">
                              {ev.title}
                            </h3>
                            <p className="mt-1 text-[13px] text-[var(--jdh-text-secondary)]">
                              {ev.city} ({ev.market}) · {ev.venueOrLink}
                            </p>
                            <p className="mt-2 line-clamp-3 text-[14px] leading-[21px] text-[var(--jdh-text-body)]">
                              {ev.description}
                            </p>
                          </div>
                        </div>

                        <div className="border-t border-[var(--jdh-border-subtle)] px-5 py-4">
                          <div className="flex items-center justify-between text-[13px]">
                            <span className="font-bold text-[var(--jdh-text-primary)]">
                              {ev.ticketPrice === 0
                                ? "Free ticket"
                                : `${ev.currency} ${ev.ticketPrice}`}
                            </span>
                            <span className="text-[12px] text-[var(--jdh-text-secondary)]">
                              {ev._count.registrations} / {ev.capacity} registered
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[4px] bg-[var(--jdh-surface-muted)]">
                            <div
                              className="h-full bg-[var(--jdh-accent-blue)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleActionClick({ type: "EVENT", item: ev })}
                            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--jdh-accent-blue-dark)] px-4 py-2.5 text-[14px] font-semibold text-[var(--jdh-bg-card)] transition-colors hover:bg-[var(--jdh-accent-blue)]"
                          >
                            <span>Register / Get ticket</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 3. Reselling — B2B Partner & Maker Attribution Card */}
            {results.resales.length > 0 && (
              <section aria-labelledby="section-reselling">
                <div className="mb-4 flex items-center gap-2">
                  <Package className="h-5 w-5 text-[var(--jdh-accent-burnt)]" />
                  <h2
                    id="section-reselling"
                    className="text-[20px] font-bold leading-[27px] text-[var(--jdh-text-primary)]"
                  >
                    Software & services reselling
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {results.resales.map((offer) => (
                    <article
                      key={offer.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--jdh-shadow-sm)]"
                    >
                      <div>
                        <div className="relative h-40 w-full overflow-hidden rounded-t-[10px] bg-[var(--jdh-surface-muted)]">
                          <img
                            src="/cards/reselling.jpg"
                            alt={offer.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                            <span className="rounded-[4px] bg-[var(--jdh-bg-card)]/95 px-2.5 py-1 text-[11px] font-bold text-[var(--jdh-text-primary)] shadow-sm">
                              {offer.offerType} resale · {offer.audience}
                            </span>
                            <span className="rounded-[4px] bg-[var(--jdh-bg-card)]/95 px-2 py-0.5 text-[11px] font-semibold text-[var(--jdh-text-secondary)] shadow-sm">
                              {offer.city} ({offer.market})
                            </span>
                          </div>
                        </div>
                        <div className="p-5">
                          <h3 className="text-[17px] font-bold leading-[22px] text-[var(--jdh-text-primary)]">
                            {offer.title}
                          </h3>
                          <p className="mt-1.5 inline-block rounded-[4px] bg-[var(--jdh-surface-blue)] px-2 py-0.5 text-[12px] font-semibold text-[var(--jdh-accent-blue-dark)]">
                            Original maker: {offer.makerName}
                          </p>
                          <p className="mt-1 text-[13px] text-[var(--jdh-text-secondary)]">
                            Resold by {offer.reseller.companyName ?? offer.reseller.name}
                          </p>
                          <p className="mt-2 line-clamp-3 text-[14px] leading-[21px] text-[var(--jdh-text-body)]">
                            {offer.description}
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-[var(--jdh-border-subtle)] px-5 py-4">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-bold text-[var(--jdh-text-primary)]">
                            {offer.priceLabel}
                          </span>
                          {offer.commissionOrMargin && (
                            <span className="rounded-[4px] bg-[var(--jdh-surface-muted)] px-2 py-0.5 text-[11px] font-bold text-[var(--jdh-accent-burnt)]">
                              {offer.commissionOrMargin}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleActionClick({ type: "RESALE", item: offer })}
                          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--jdh-accent-blue)] px-4 py-2.5 text-[14px] font-semibold text-[var(--jdh-bg-card)] transition-colors hover:bg-[var(--jdh-accent-blue-dark)]"
                        >
                          <span>Request resale offer</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 4. Refer — Tracked Requirement & Hop Chain Card */}
            {results.referrals.length > 0 && (
              <section aria-labelledby="section-refer">
                <div className="mb-4 flex items-center gap-2">
                  <GitBranch className="h-5 w-5 text-[var(--jdh-accent-green)]" />
                  <h2
                    id="section-refer"
                    className="text-[20px] font-bold leading-[27px] text-[var(--jdh-text-primary)]"
                  >
                    Tracked referrals
                  </h2>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {results.referrals.map((ref) => (
                    <article
                      key={ref.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--jdh-shadow-sm)]"
                    >
                      <div>
                        <div className="relative h-40 w-full overflow-hidden rounded-t-[10px] bg-[var(--jdh-surface-muted)]">
                          <img
                            src="/cards/referrals.jpg"
                            alt={ref.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                            <span className="rounded-[4px] bg-[var(--jdh-bg-card)]/95 px-2.5 py-1 text-[11px] font-bold text-[var(--jdh-accent-burnt)] shadow-sm">
                              {ref.segment} · {ref.status.replace("_", " ")}
                            </span>
                            <span className="rounded-[4px] bg-[var(--jdh-bg-card)]/95 px-2 py-0.5 text-[11px] font-semibold text-[var(--jdh-text-secondary)] shadow-sm">
                              {ref.city} ({ref.market})
                            </span>
                          </div>
                        </div>
                        <div className="p-5">
                          <h3 className="text-[17px] font-bold leading-[22px] text-[var(--jdh-text-primary)]">
                            {ref.title}
                          </h3>
                          <p className="mt-2 line-clamp-3 text-[14px] leading-[21px] text-[var(--jdh-text-body)]">
                            {ref.requirement}
                          </p>
                          {ref.hops.length > 0 && (
                            <p className="mt-2 border-l-2 border-[var(--jdh-accent-blue)] pl-2.5 text-[12px] text-[var(--jdh-text-secondary)]">
                              Latest hop → {ref.hops[ref.hops.length - 1].toName}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="border-t border-[var(--jdh-border-subtle)] px-5 py-4">
                        <div className="flex items-center justify-between text-[13px] text-[var(--jdh-text-secondary)]">
                          <span className="flex items-center gap-1 font-bold text-[var(--jdh-accent-green)]">
                            <Sparkles className="h-3.5 w-3.5" />
                            Reward: {ref.rewardValue}
                          </span>
                          <span>{ref.hops.length} hop(s)</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleActionClick({ type: "REFER_PASS", item: ref })}
                          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--jdh-accent-green)] px-4 py-2.5 text-[14px] font-semibold text-[var(--jdh-bg-card)] transition-colors hover:bg-[var(--jdh-accent-green-bright)]"
                        >
                          <UserCheck className="h-4 w-4" />
                          <span>Refer someone who can do it</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
        </>
        )}
      </main>
      </div>

      {!lockedPart && !lockedSector && <ExploreShowcaseSections />}

      <SiteFooter />

      <AuthModal
        open={authOpen}
        defaultRole={authIntent === "PROVIDER_FLOW" ? "PROVIDER" : "SEEKER"}
        subtitle={
          authIntent === "PROVIDER_FLOW"
            ? "Sign in or create a provider account to list your business, services, and contact details."
            : undefined
        }
        onClose={() => {
          setAuthOpen(false);
          setPendingAction(null);
          setAuthIntent("DEFAULT");
        }}
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          const profileMarket = loggedInUser.market || "ALL";
          const profileCity = loggedInUser.city || "";
          setMarket(profileMarket);
          setLocation(profileCity);
          if (authIntent === "PROVIDER_FLOW") {
            setAuthIntent("DEFAULT");
            router.push("/dashboard");
            return;
          }
          if (shouldShowListings) {
            void runSearch({ m: profileMarket, loc: profileCity });
          }
          if (pendingAction) {
            setActiveAction(pendingAction);
            setPendingAction(null);
          }
        }}
      />

      <ActionModal
        action={activeAction}
        onClose={() => setActiveAction(null)}
        onCompleted={() => {
          void runSearch();
        }}
      />

      {directoryQuoteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-[12px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--jdh-accent-blue)]">
                  Directory Quote Request
                </p>
                <h3 className="mt-1 text-[18px] font-bold text-[var(--jdh-text-primary)]">
                  {directoryQuoteTarget.name}
                </h3>
                <p className="text-[12px] text-[var(--jdh-text-muted)]">
                  {[directoryQuoteTarget.area, directoryQuoteTarget.city].filter(Boolean).join(", ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDirectoryQuoteTarget(null)}
                className="rounded-md px-2 py-1 text-[13px] font-semibold text-[var(--jdh-text-muted)] hover:bg-[var(--jdh-surface-muted)]"
              >
                Close
              </button>
            </div>

            {dirFeedback ? (
              <div
                className={`mt-4 rounded-[8px] border p-4 text-[13px] ${
                  dirFeedback.ok
                    ? "border-[var(--jdh-accent-green)]/40 bg-[#EEFBF0] text-[var(--jdh-text-primary)]"
                    : "border-[var(--color-error-border)] bg-[var(--color-error-bg)] text-[var(--color-error)]"
                }`}
              >
                <p className="font-semibold">{dirFeedback.message}</p>
                {dirFeedback.ok && dirFeedback.claimUrl && (() => {
                  const origin =
                    typeof window !== "undefined" ? window.location.origin : "";
                  const fullClaimUrl = `${origin}${dirFeedback.claimUrl}`;
                  const msgLines = [
                    `Hi ${directoryQuoteTarget.name}, I found your business on Lead Orbit and submitted an enquiry:`,
                    dirFeedback.requirement ? `Requirement: ${dirFeedback.requirement}` : "",
                    dirFeedback.budget ? `Budget: ${dirFeedback.budget}` : "",
                    dirFeedback.preferredDate ? `Preferred Date: ${dirFeedback.preferredDate}` : "",
                    `Claim & reply to my lead on Lead Orbit: ${fullClaimUrl}`,
                  ]
                    .filter(Boolean)
                    .join("\n");
                  const cleanPhone = (directoryQuoteTarget.phone ?? "").replace(/[^\d]/g, "");
                  const waHref = cleanPhone
                    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msgLines)}`
                    : null;
                  const mailHref = directoryQuoteTarget.email
                    ? `mailto:${directoryQuoteTarget.email}?subject=${encodeURIComponent(
                        `New Lead Orbit enquiry for ${directoryQuoteTarget.name}`
                      )}&body=${encodeURIComponent(msgLines)}`
                    : null;
                  return (
                    <div className="mt-3 space-y-2">
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noreferrer"
                          className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#16A34A] px-3.5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#15803D]"
                        >
                          <span>Send to Vendor on WhatsApp →</span>
                        </a>
                      )}
                      {mailHref && (
                        <a
                          href={mailHref}
                          className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--jdh-accent-blue)] px-3.5 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)]"
                        >
                          <span>Send Email to Vendor →</span>
                        </a>
                      )}
                      <p className="text-[11px] text-[var(--jdh-text-secondary)]">
                        Vendor claim link:{" "}
                        <Link
                          href={dirFeedback.claimUrl}
                          className="font-bold text-[var(--uc-color-3)] underline"
                        >
                          {dirFeedback.claimUrl}
                        </Link>
                      </p>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <form onSubmit={handleDirectoryQuoteSubmit} className="mt-4 space-y-3">
                <div>
                  <label className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                    Your Requirement *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={dirReq}
                    onChange={(e) => setDirReq(e.target.value)}
                    placeholder="Describe what you need, timeline, or service details..."
                    className="mt-1 w-full rounded-[8px] border border-[var(--jdh-border-light)] px-3 py-2 text-[13px] outline-none focus:border-[var(--jdh-accent-blue)]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                      Preferred Date
                    </label>
                    <input
                      type="date"
                      value={dirDate}
                      onChange={(e) => setDirDate(e.target.value)}
                      className="mt-1 w-full rounded-[8px] border border-[var(--jdh-border-light)] px-3 py-2 text-[13px] outline-none focus:border-[var(--jdh-accent-blue)]"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                      Estimated Budget
                    </label>
                    <input
                      type="text"
                      value={dirBudget}
                      onChange={(e) => setDirBudget(e.target.value)}
                      placeholder="e.g. ₹5,000"
                      className="mt-1 w-full rounded-[8px] border border-[var(--jdh-border-light)] px-3 py-2 text-[13px] outline-none focus:border-[var(--jdh-accent-blue)]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={dirSubmitting}
                  className="w-full rounded-[8px] bg-[var(--jdh-accent-blue)] py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)] disabled:opacity-60"
                >
                  {dirSubmitting ? "Saving request..." : "Save & Send Request"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Right-Edge Vertical Floating Segment Tabs */}
      <nav
        aria-label="Platform segment navigation"
        className="font-jdh fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-1.5 sm:flex"
      >
        {(
          [
            {
              href: "/services/lead-generation",
              label: "Lead Gen",
              active: lockedPart === "LEAD_GEN" || (!lockedPart && !lockedSector),
              bg: "bg-[var(--uc-color-3)] hover:opacity-95",
            },
            {
              href: "/services/networking-events",
              label: "Networking",
              active: lockedPart === "NETWORKING",
              bg: "bg-[var(--jdh-accent-blue)] hover:bg-[var(--jdh-accent-blue-dark)]",
            },
            {
              href: "/services/reselling",
              label: "Reselling",
              active: lockedPart === "RESELLING",
              bg: "bg-[var(--jdh-accent-burnt)] hover:bg-[var(--jdh-accent-orange)]",
            },
            {
              href: "/services/referrals",
              label: "Referrals",
              active: lockedPart === "REFER",
              bg: "bg-[var(--jdh-accent-green)] hover:bg-[var(--jdh-accent-green-bright)]",
            },
          ] as const
        ).map((seg) => (
          <Link
            key={seg.href}
            href={seg.href}
            className={`rounded-l-[10px] py-3.5 text-[12px] font-bold tracking-wide text-white shadow-[var(--jdh-shadow-sm)] transition-all [writing-mode:vertical-rl] rotate-180 ${seg.bg} ${
              seg.active ? "px-3.5 ring-2 ring-white" : "px-2.5 opacity-90 hover:opacity-100"
            }`}
          >
            {seg.label}
          </Link>
        ))}
      </nav>

      <MobileBottomNav activePart={lockedPart ?? "LEAD_GEN"} />
    </div>
  );
}
