"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Eye,
  Heart,
  Mail,
  MapPin,
  Phone,
  Share2,
  Sparkles,
  Star,
} from "lucide-react";
import type { ServiceListingItem, UserProfile } from "@/types/domain";
import { ActionModal, type ActiveAction } from "./ActionModal";
import { AuthModal } from "./AuthModal";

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
  return "/cards/it-software.jpg";
}

interface ProviderInfo {
  id: string;
  name: string;
  email?: string | null;
  companyName: string | null;
  city: string;
  market: string;
  phone: string | null;
  address: string | null;
  bio: string | null;
  avatarUrl?: string | null;
  headline?: string | null;
  website?: string | null;
  isPublicProfileActive?: boolean;
  verificationStatus: string;
  createdAt: string;
}

interface FeaturedItem {
  id: string;
  title: string;
  itemType: string;
  url: string;
  description: string;
}

interface EndorsementItem {
  id: string;
  relationship: string;
  message: string;
  createdAt: string;
  fromUser: {
    id: string;
    slug?: string | null;
    name: string;
    companyName: string | null;
    city: string;
    verificationStatus: string;
  };
}

export function ProviderProfileClient({
  provider,
  listings,
  featuredItems = [],
  initialEndorsements = [],
  initialUser,
}: {
  provider: ProviderInfo;
  listings: Array<ServiceListingItem & { viewCount: number; isFeatured: boolean }>;
  featuredItems?: FeaturedItem[];
  initialEndorsements?: EndorsementItem[];
  initialUser: UserProfile | null;
}) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<ActiveAction>(null);
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isFav, setIsFav] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [endorsements, setEndorsements] = useState<EndorsementItem[]>(initialEndorsements);
  const [endorseRel, setEndorseRel] = useState("Business Partner");
  const [endorseMsg, setEndorseMsg] = useState("");
  const [endorseSaving, setEndorseSaving] = useState(false);

  async function submitEndorsement(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setAuthOpen(true);
      return;
    }
    if (!endorseMsg.trim()) return;
    setEndorseSaving(true);
    try {
      const res = await fetch("/api/endorsements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toProviderId: provider.id,
          relationship: endorseRel,
          message: endorseMsg,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.endorsement) {
        setEndorsements((prev) => [
          json.endorsement,
          ...prev.filter((item) => item.id !== json.endorsement.id),
        ]);
        setEndorseMsg("");
      }
    } finally {
      setEndorseSaving(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    fetch("/api/bookmarks")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j) return;
        setIsFav((j.favoriteProviderIds ?? []).includes(provider.id));
        setSavedIds(new Set(j.savedListingIds ?? []));
      })
      .catch(() => {});
  }, [user, provider.id]);

  async function toggleFavoriteBusiness() {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "FAVORITE_BUSINESS", providerId: provider.id }),
    });
    if (res.ok) {
      const j = await res.json();
      setIsFav(Boolean(j.active));
    }
  }

  async function toggleSavedService(listingId: string) {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "SAVED_SERVICE", listingId }),
    });
    if (res.ok) {
      const j = await res.json();
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (j.active) next.add(listingId);
        else next.delete(listingId);
        return next;
      });
    }
  }

  const displayName = provider.companyName || provider.name;
  const totalViews = listings.reduce((sum, l) => sum + (l.viewCount ?? 0), 0);

  async function copyUrl(key: string, path?: string) {
    try {
      const url = path ? `${window.location.origin}${path}` : window.location.href;
      await navigator.clipboard.writeText(url);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setCopiedId(null);
    }
  }

  function openWhatsAppShare() {
    const url = window.location.href;
    const text = encodeURIComponent(
      `Check out ${displayName} on Lead Orbit (${listings.length} services in ${provider.city}): ${url}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  }

  function triggerAction(action: ActiveAction) {
    if (!user) {
      setPendingAction(action);
      setAuthOpen(true);
      return;
    }
    setActiveAction(action);
  }

  return (
    <div className="min-h-screen bg-[var(--jdh-bg-page)] pb-20 sm:pb-12">
      {/* Header */}
      <header className="font-jd sticky top-0 z-30 border-b border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/explore"
              className="flex shrink-0 items-center gap-1.5 rounded-[5px] border border-[var(--jdh-border-light)] px-3 py-1.5 text-[13px] font-semibold text-[var(--jdh-text-primary)] hover:bg-[var(--jdh-surface-muted)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Explore</span>
            </Link>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold text-[var(--jdh-text-primary)]">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-[var(--jdh-text-secondary)]">
                Business Profile · {provider.city} ({provider.market})
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void toggleFavoriteBusiness()}
              className={`flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 text-[12px] font-semibold ${
                isFav
                  ? "border-[var(--bms-accent)] bg-[#FFF1F3] text-[var(--bms-accent)]"
                  : "border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] text-[var(--jdh-text-primary)]"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-current" : ""}`} />
              <span className="hidden sm:inline">{isFav ? "Favorited" : "Favorite"}</span>
            </button>
            <button
              type="button"
              onClick={() => void copyUrl("profile")}
              className="flex items-center gap-1.5 rounded-[5px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] px-3 py-1.5 text-[12px] font-semibold text-[var(--jdh-accent-blue-dark)] hover:bg-[var(--jdh-surface-blue)]"
            >
              {copiedId === "profile" ? (
                <Check className="h-3.5 w-3.5 text-[var(--jdh-accent-green)]" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
              <span>{copiedId === "profile" ? "Profile copied!" : "Share Business"}</span>
            </button>
            {user ? (
              <Link
                href="/dashboard"
                className="rounded-[5px] bg-[var(--uc-color-3)] px-3 py-1.5 text-[12px] font-semibold text-white hover:opacity-95"
              >
                Dashboard
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-[5px] bg-[var(--jdh-accent-blue)] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)]"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="font-jdh mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {provider.isPublicProfileActive === false && (
          <div className="rounded-[10px] border border-[var(--jdh-accent-orange)]/40 bg-[#FFF7F3] px-4 py-3 text-[13px] font-semibold text-[var(--jdh-accent-burnt)]">
            Your public business storefront is currently paused. Only you (or an Admin) can see this preview. Re-enable it in Profile &amp; Verification.
          </div>
        )}
        {/* Business Profile Hero Banner */}
        <section className="overflow-hidden rounded-[12px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] shadow-[0_2px_10px_rgba(0,0,0,0.05)]">
          <div className="bg-gradient-to-r from-[#EEF4FF] via-[#F7F5FF] to-[#FFF7F3] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="flex items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border-2 border-white bg-white shadow-xs">
                    {provider.avatarUrl ? (
                      <img src={provider.avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-[22px] font-bold text-[var(--uc-color-3)]">
                        {displayName.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-[200px] bg-[var(--uc-color-3)] px-3 py-1 text-[11px] font-bold text-white">
                        <Building2 className="h-3.5 w-3.5" />
                        Business Profile
                      </span>
                      {provider.verificationStatus === "VERIFIED" && (
                        <span className="inline-flex items-center gap-1 rounded-[200px] bg-[var(--jdh-accent-green)] px-3 py-1 text-[11px] font-bold text-white">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Admin Verified
                        </span>
                      )}
                      {endorsements.length >= 5 && (
                        <span className="inline-flex items-center gap-1 rounded-[200px] bg-[var(--jdh-accent-orange)] px-3 py-1 text-[11px] font-bold text-white">
                          <Sparkles className="h-3 w-3" />
                          Highly Recommended Partner
                        </span>
                      )}
                      <span className="rounded-[200px] bg-white px-3 py-1 text-[11px] font-semibold text-[var(--jdh-text-primary)] shadow-2xs">
                        {provider.city} ({provider.market})
                      </span>
                    </div>

                    <h1 className="mt-2.5 text-[26px] font-bold leading-[32px] text-[var(--jdh-text-primary)] sm:text-[32px] sm:leading-[38px]">
                      {displayName}
                    </h1>
                    {provider.headline && (
                      <p className="mt-1 text-[15px] font-semibold text-[var(--uc-color-3)]">
                        {provider.headline}
                      </p>
                    )}
                    <p className="mt-0.5 text-[13px] font-semibold text-[var(--jdh-accent-blue-dark)]">
                      Managed by {provider.name}
                    </p>
                  </div>
                </div>
                {provider.bio && (
                  <p className="mt-3 text-[14px] leading-[22px] text-[var(--jdh-text-body)]">
                    {provider.bio}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-4 text-[13px] text-[var(--jdh-text-body)]">
                  {provider.address && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[var(--uc-color-3)]" />
                      {provider.address}
                    </span>
                  )}
                  {provider.phone && (
                    <a
                      href={`tel:${provider.phone}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--jdh-accent-blue-dark)] hover:underline"
                    >
                      <Phone className="h-4 w-4" />
                      {provider.phone}
                    </a>
                  )}
                  {provider.email && (
                    <a
                      href={`mailto:${provider.email}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--jdh-accent-blue-dark)] hover:underline"
                    >
                      <Mail className="h-4 w-4" />
                      {provider.email}
                    </a>
                  )}
                  {provider.website && (
                    <a
                      href={provider.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--uc-color-3)] hover:underline"
                    >
                      Website ↗
                    </a>
                  )}
                </div>
              </div>

              {/* Share & Stats Card */}
              <div className="w-full shrink-0 rounded-[10px] border border-[var(--jdh-border-light)] bg-white p-5 shadow-xs lg:w-80">
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-[8px] bg-[var(--jdh-bg-page)] p-3">
                    <p className="text-[22px] font-bold text-[var(--uc-color-3)]">
                      {listings.length}
                    </p>
                    <p className="text-[11px] font-semibold text-[var(--jdh-text-secondary)]">
                      Active Services
                    </p>
                  </div>
                  <div className="rounded-[8px] bg-[var(--jdh-bg-page)] p-3">
                    <p className="text-[22px] font-bold text-[var(--jdh-accent-blue-dark)]">
                      {totalViews}
                    </p>
                    <p className="text-[11px] font-semibold text-[var(--jdh-text-secondary)]">
                      Total Profile Views
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <button
                    type="button"
                    onClick={() => void copyUrl("profile-card")}
                    className="flex w-full items-center justify-center gap-2 rounded-[7px] bg-[var(--uc-color-3)] px-4 py-2.5 text-[13px] font-bold text-white transition-opacity hover:opacity-95"
                  >
                    {copiedId === "profile-card" ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Share2 className="h-4 w-4" />
                    )}
                    <span>
                      {copiedId === "profile-card"
                        ? "Business link copied!"
                        : "Copy Business Profile Link"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={openWhatsAppShare}
                    className="flex w-full items-center justify-center gap-2 rounded-[7px] border border-[var(--jdh-accent-green)] bg-[#EEFBF0] px-4 py-2 text-[13px] font-bold text-[var(--jdh-accent-green)] hover:bg-[#DFF7E4]"
                  >
                    <Mail className="h-4 w-4" />
                    <span>Share Business on WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* All Services Offered by This Business */}
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-[var(--uc-color-3)]" />
              <h2 className="text-[20px] font-bold text-[var(--jdh-text-primary)]">
                Services by {displayName} ({listings.length})
              </h2>
            </div>
            <span className="text-[12px] text-[var(--jdh-text-secondary)]">
              Click any service to open or share its dedicated link
            </span>
          </div>

          {listings.length === 0 ? (
            <div className="rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-8 text-center text-[14px] text-[var(--jdh-text-body)]">
              No active verified services listed yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {listings.map((item) => (
                <article
                  key={item.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--jdh-shadow-sm)]"
                >
                  <div>
                    <div className="relative h-44 w-full overflow-hidden bg-[var(--jdh-surface-muted)]">
                      <img
                        src={getListingCardImage(item.segment, item.imageUrl)}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                      <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                        <span className="rounded-[4px] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--jdh-accent-blue-dark)]">
                          {item.segment} · {item.audience}
                        </span>
                        {item.isFeatured && (
                          <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--jdh-accent-orange)] px-2 py-1 text-[11px] font-bold text-white">
                            <Sparkles className="h-3 w-3" />
                            Featured
                          </span>
                        )}
                      </div>
                      <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-[12px] font-semibold text-white">
                        <span>{item.city}</span>
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-black/50 px-2 py-0.5 text-[11px]">
                          <Eye className="h-3 w-3" />
                          {item.viewCount} views
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <Link href={`/business/${item.slug || item.id}`} className="group/t block">
                        <h3 className="text-[17px] font-bold leading-[22px] text-[var(--jdh-text-primary)] group-hover/t:text-[var(--jdh-accent-blue-dark)] group-hover/t:underline">
                          {item.title}
                        </h3>
                      </Link>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--jdh-accent-green)] px-2 py-0.5 text-[11px] font-bold text-white">
                          <Star className="h-3 w-3 fill-white" />
                          {item.reviewCount > 0 ? item.rating.toFixed(1) : "New"}
                        </span>
                        <span className="text-[12px] font-semibold text-[var(--jdh-text-primary)]">
                          {item.priceRange}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-3 text-[13px] leading-[20px] text-[var(--jdh-text-body)]">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[var(--jdh-border-subtle)] px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => triggerAction({ type: "ENQUIRY", item })}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[var(--jdh-accent-blue)] px-3 py-2 text-[13px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)]"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{user ? "Book / Connect" : "Sign in"}</span>
                      </button>
                      <Link
                        href={`/business/${item.slug || item.id}`}
                        className="rounded-[6px] border border-[var(--jdh-border-light)] px-2.5 py-2 text-[12px] font-semibold text-[var(--jdh-text-primary)] hover:bg-[var(--jdh-surface-muted)]"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        title={savedIds.has(item.id) ? "Remove saved service" : "Save service"}
                        onClick={() => void toggleSavedService(item.id)}
                        className={`rounded-[6px] border px-2.5 py-2 text-[12px] font-semibold ${
                          savedIds.has(item.id)
                            ? "border-[var(--uc-color-3)] bg-[#F5F1FF] text-[var(--uc-color-3)]"
                            : "border-[var(--jdh-border-light)] text-[var(--jdh-text-secondary)] hover:bg-[var(--jdh-surface-muted)]"
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${savedIds.has(item.id) ? "fill-current" : ""}`} />
                      </button>
                      <button
                        type="button"
                        title="Share this service link"
                        onClick={() => void copyUrl(`svc-${item.id}`, `/business/${item.slug || item.id}`)}
                        className="flex items-center gap-1 rounded-[6px] border border-[var(--jdh-border-light)] px-2.5 py-2 text-[12px] font-semibold text-[var(--jdh-accent-blue-dark)] hover:bg-[var(--jdh-surface-blue)]"
                      >
                        {copiedId === `svc-${item.id}` ? (
                          <Check className="h-3.5 w-3.5 text-[var(--jdh-accent-green)]" />
                        ) : (
                          <Share2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Featured Portfolio & Links (LinkedIn-style) */}
        {featuredItems.length > 0 && (
          <section className="rounded-[12px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[var(--uc-color-3)]" />
              <h2 className="text-[19px] font-bold text-[var(--jdh-text-primary)]">
                Featured Work &amp; Portfolio ({featuredItems.length})
              </h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {featuredItems.map((fi) => (
                <a
                  key={fi.id}
                  href={fi.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-page)] p-4 transition-all hover:border-[var(--uc-color-3)] hover:bg-white"
                >
                  <span className="rounded-[4px] bg-[#F5F1FF] px-2 py-0.5 text-[10px] font-bold text-[var(--uc-color-3)]">
                    {fi.itemType}
                  </span>
                  <p className="mt-2 text-[15px] font-bold text-[var(--jdh-text-primary)] group-hover:text-[var(--uc-color-3)]">
                    {fi.title} ↗
                  </p>
                  {fi.description && (
                    <p className="mt-1 line-clamp-2 text-[12px] text-[var(--jdh-text-body)]">
                      {fi.description}
                    </p>
                  )}
                </a>
              ))}
            </div>
          </section>
        )}

        {/* B2B Partner Endorsements (Separate from Customer Booking Reviews) */}
        <section className="rounded-[12px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[19px] font-bold text-[var(--jdh-text-primary)]">
                Partner Recommendations &amp; Endorsements ({endorsements.length})
              </h2>
              <p className="text-[12px] text-[var(--jdh-text-secondary)]">
                Endorsements from fellow businesses and verified partners on Lead Orbit
              </p>
            </div>
          </div>

          {user?.id !== provider.id && (
            <form onSubmit={submitEndorsement} className="grid gap-2.5 rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-page)] p-4 sm:grid-cols-12">
              <select
                value={endorseRel}
                onChange={(e) => setEndorseRel(e.target.value)}
                className="rounded-[6px] border border-[var(--jdh-border-light)] bg-white px-3 py-2 text-[13px] sm:col-span-3"
              >
                <option value="Business Partner">Business Partner</option>
                <option value="Referral Partner">Referral Partner</option>
                <option value="Worked Together">Worked Together</option>
                <option value="Vendor / Supplier">Vendor / Supplier</option>
              </select>
              <input
                required
                placeholder={`Write a partner endorsement for ${displayName}...`}
                value={endorseMsg}
                onChange={(e) => setEndorseMsg(e.target.value)}
                className="rounded-[6px] border border-[var(--jdh-border-light)] bg-white px-3 py-2 text-[13px] sm:col-span-7"
              />
              <button
                type="submit"
                disabled={endorseSaving}
                className="rounded-[6px] bg-[var(--uc-color-3)] px-3 py-2 text-[13px] font-bold text-white hover:opacity-95 disabled:opacity-50 sm:col-span-2"
              >
                {endorseSaving ? "Saving..." : "Endorse"}
              </button>
            </form>
          )}

          {endorsements.length === 0 ? (
            <p className="text-[13px] text-[var(--jdh-text-body)]">
              No partner endorsements yet.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {endorsements.map((end) => (
                <div
                  key={end.id}
                  className="rounded-[10px] border border-[var(--jdh-border-subtle)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-bold text-[var(--jdh-text-primary)]">
                      {end.fromUser.companyName || end.fromUser.name}
                    </span>
                    <span className="rounded-[200px] bg-[var(--jdh-surface-blue)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--jdh-accent-blue-dark)]">
                      {end.relationship}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] text-[var(--jdh-text-body)]">
                    &ldquo;{end.message}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setPendingAction(null);
        }}
        onSuccess={(u) => {
          setUser(u);
          setAuthOpen(false);
          if (pendingAction) {
            setActiveAction(pendingAction);
            setPendingAction(null);
          }
        }}
      />

      <ActionModal
        action={activeAction}
        onClose={() => setActiveAction(null)}
        onCompleted={() => setActiveAction(null)}
      />
    </div>
  );
}
