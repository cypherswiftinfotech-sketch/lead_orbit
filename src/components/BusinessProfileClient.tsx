"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Calendar,
  Check,
  Clock,
  Eye,
  Globe,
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

interface BusinessReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { name: string };
}

export function BusinessProfileClient({
  listing,
  reviews,
  initialUser,
}: {
  listing: ServiceListingItem & { viewCount: number; isFeatured: boolean };
  reviews: BusinessReviewItem[];
  initialUser: UserProfile | null;
}) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<ActiveAction>(null);
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const [copied, setCopied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetch("/api/bookmarks")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j) return;
        setIsSaved((j.savedListingIds ?? []).includes(listing.id));
        setIsFav((j.favoriteProviderIds ?? []).includes(listing.ownerId));
      })
      .catch(() => {});
  }, [user, listing.id, listing.ownerId]);

  async function toggleBookmark(type: "SAVED_SERVICE" | "FAVORITE_BUSINESS") {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        type === "SAVED_SERVICE"
          ? { type, listingId: listing.id }
          : { type, providerId: listing.ownerId }
      ),
    });
    if (!res.ok) return;
    const j = await res.json();
    if (type === "SAVED_SERVICE") setIsSaved(Boolean(j.active));
    else setIsFav(Boolean(j.active));
  }

  const areasList = (listing.serviceAreas ?? "")
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
  const keywordList = listing.keywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  function triggerAction(action: ActiveAction) {
    if (!user) {
      setPendingAction(action);
      setAuthOpen(true);
      return;
    }
    setActiveAction(action);
  }

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--jdh-bg-page)] pb-24 sm:pb-12">
      {/* Top Bar */}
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
                {listing.companyName}
              </p>
              <p className="truncate text-[11px] text-[var(--jdh-text-secondary)]">
                {listing.segment} · {listing.city} ({listing.market})
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void toggleBookmark("SAVED_SERVICE")}
              className={`flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 text-[12px] font-semibold ${
                isSaved
                  ? "border-[var(--uc-color-3)] bg-[#F5F1FF] text-[var(--uc-color-3)]"
                  : "border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] text-[var(--jdh-text-primary)]"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
              <span className="hidden sm:inline">{isSaved ? "Saved" : "Save"}</span>
            </button>
            <button
              type="button"
              onClick={() => void toggleBookmark("FAVORITE_BUSINESS")}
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
              onClick={() => void handleCopyShareLink()}
              className="flex items-center gap-1.5 rounded-[5px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] px-3 py-1.5 text-[12px] font-semibold text-[var(--jdh-accent-blue-dark)] hover:bg-[var(--jdh-surface-blue)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--jdh-accent-green)]" /> : <Share2 className="h-3.5 w-3.5" />}
              <span>{copied ? "Link copied!" : "Share"}</span>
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

      <main className="font-jdh mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Hero Business Card */}
        <section className="overflow-hidden rounded-[12px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] shadow-[0_2px_10px_rgba(0,0,0,0.05)]">
          <div className="grid lg:grid-cols-12">
            {/* Cover Image */}
            <div className="relative h-56 bg-[var(--jdh-surface-muted)] lg:col-span-5 lg:h-auto lg:min-h-[280px]">
              <img
                src={listing.imageUrl || getListingCardImage(listing.segment)}
                alt={`${listing.companyName} — ${listing.title}`}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                {listing.isFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-[200px] bg-[var(--jdh-accent-orange)] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                    <Sparkles className="h-3 w-3" />
                    Featured Spotlight
                  </span>
                )}
                {listing.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-[200px] bg-[var(--jdh-accent-green)] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified Business
                  </span>
                )}
              </div>
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                <span className="rounded-[4px] bg-black/60 px-2.5 py-1 text-[12px] font-semibold backdrop-blur-xs">
                  {listing.segment} · {listing.audience}
                </span>
                <span className="inline-flex items-center gap-1 rounded-[4px] bg-black/60 px-2.5 py-1 text-[12px] font-semibold backdrop-blur-xs">
                  <Eye className="h-3.5 w-3.5" />
                  {listing.viewCount} views
                </span>
              </div>
            </div>

            {/* Business Summary & Primary CTAs */}
            <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--jdh-text-secondary)]">
                  <span className="rounded-[4px] bg-[var(--jdh-surface-blue)] px-2 py-0.5 font-semibold text-[var(--jdh-accent-blue-dark)]">
                    {listing.city}
                    {listing.state ? `, ${listing.state}` : ""} ({listing.market})
                  </span>
                  {listing.yearsInBusiness ? (
                    <span className="rounded-[4px] bg-[var(--jdh-surface-muted)] px-2 py-0.5 font-semibold text-[var(--jdh-text-primary)]">
                      {listing.yearsInBusiness}+ yrs experience
                    </span>
                  ) : null}
                  {listing.warrantyBadge && (
                    <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#EEFBF0] px-2 py-0.5 font-bold text-[var(--jdh-accent-green)]">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {listing.warrantyBadge}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--jdh-accent-green)]">
                    <Clock className="h-3.5 w-3.5" />
                    {listing.responseTime}
                  </span>
                </div>

                <h1 className="mt-2.5 text-[24px] font-bold leading-[30px] text-[var(--jdh-text-primary)] sm:text-[28px] sm:leading-[34px]">
                  {listing.title}
                </h1>
                <p className="mt-1 text-[15px] font-semibold text-[var(--uc-color-3)]">
                  <Link
                    href={`/provider/${listing.owner.slug || listing.ownerId}`}
                    className="hover:underline"
                  >
                    {listing.companyName}
                  </Link>{" "}
                  · Contact: {listing.owner.name}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 rounded-[5px] bg-[var(--jdh-accent-green)] px-2.5 py-1 text-[13px] font-bold text-white">
                    <Star className="h-3.5 w-3.5 fill-white" />
                    {listing.reviewCount > 0 ? listing.rating.toFixed(1) : "New"}
                  </span>
                  <span className="text-[13px] font-medium text-[var(--jdh-text-body)]">
                    {listing.reviewCount} verified booking{" "}
                    {listing.reviewCount === 1 ? "review" : "reviews"}
                  </span>
                  <span className="text-[13px] font-bold text-[var(--jdh-text-primary)]">
                    · {listing.priceRange}
                  </span>
                </div>

                <p className="mt-4 text-[14px] leading-[22px] text-[var(--jdh-text-body)]">
                  {listing.description}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5 border-t border-[var(--jdh-border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() =>
                    triggerAction({
                      type: "ENQUIRY",
                      item: listing,
                    })
                  }
                  className="flex flex-1 items-center justify-center gap-2 rounded-[7px] bg-[var(--uc-color-3)] px-4 py-2.5 text-[14px] font-bold text-white transition-opacity hover:opacity-95 sm:flex-initial"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Book Appointment</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerAction({
                      type: "ENQUIRY",
                      item: listing,
                    })
                  }
                  className="flex flex-1 items-center justify-center gap-2 rounded-[7px] bg-[var(--jdh-accent-blue)] px-4 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[var(--jdh-accent-blue-dark)] sm:flex-initial"
                >
                  <Phone className="h-4 w-4" />
                  <span>Request Call</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerAction({
                      type: "ENQUIRY",
                      item: listing,
                    })
                  }
                  className="flex items-center justify-center gap-2 rounded-[7px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] px-4 py-2.5 text-[14px] font-semibold text-[var(--jdh-text-primary)] hover:bg-[var(--jdh-surface-muted)]"
                >
                  <Briefcase className="h-4 w-4" />
                  <span>Send Enquiry</span>
                </button>
                <Link
                  href={`/provider/${listing.owner.slug || listing.ownerId}`}
                  className="flex items-center justify-center gap-2 rounded-[7px] border border-[var(--uc-color-5)] bg-[var(--jd-bg-blog-card-3)] px-4 py-2.5 text-[14px] font-semibold text-[var(--uc-color-3)] hover:opacity-95"
                >
                  <span>View Business Profile</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    const text = encodeURIComponent(
                      `Check out ${listing.title} by ${listing.companyName} on Lead Orbit: ${window.location.href}`
                    );
                    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
                  }}
                  className="flex items-center justify-center gap-2 rounded-[7px] border border-[var(--jdh-accent-green)] bg-[#EEFBF0] px-4 py-2.5 text-[14px] font-semibold text-[var(--jdh-accent-green)] hover:bg-[#DFF7E4]"
                >
                  <Share2 className="h-4 w-4" />
                  <span>WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Details Grid */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Portfolio Gallery, Packages, Areas, Keywords & Reviews */}
          <div className="space-y-6 lg:col-span-7">
            {(() => {
              let gallery: string[] = [];
              if (listing.galleryUrlsJson) {
                try {
                  const parsed = JSON.parse(listing.galleryUrlsJson);
                  if (Array.isArray(parsed)) gallery = parsed.filter((u) => typeof u === "string" && u.trim());
                } catch {
                  gallery = [];
                }
              }
              if (gallery.length === 0) return null;
              return (
                <section className="rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-bold text-[var(--jdh-text-primary)]">
                      Work &amp; Portfolio Gallery ({gallery.length})
                    </h2>
                    <span className="text-[11px] font-medium text-[var(--jdh-text-secondary)]">
                      Click any photo to enlarge
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {gallery.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightboxUrl(url)}
                        className="group relative h-28 overflow-hidden rounded-[8px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-surface-muted)]"
                      >
                        <img
                          src={url}
                          alt={`${listing.companyName} portfolio ${idx + 1}`}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      </button>
                    ))}
                  </div>
                </section>
              );
            })()}
            {(() => {
              let pkgs: Array<{ name: string; price: string; description?: string }> = [];
              if (listing.packagesJson) {
                try {
                  const parsed = JSON.parse(listing.packagesJson);
                  if (Array.isArray(parsed)) pkgs = parsed;
                } catch {
                  pkgs = [];
                }
              }
              if (pkgs.length === 0) return null;
              return (
                <section className="rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-5">
                  <h2 className="text-[17px] font-bold text-[var(--jdh-text-primary)]">
                    Service Packages &amp; Rate Card
                  </h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {pkgs.map((pkg, idx) => (
                      <div
                        key={idx}
                        className="rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jdh-bg-page)] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-bold text-[var(--uc-color-1)]">
                            {pkg.name}
                          </span>
                          <span className="rounded-[4px] bg-[#F5F1FF] px-2 py-0.5 text-[12px] font-bold text-[var(--uc-color-3)]">
                            {pkg.price}
                          </span>
                        </div>
                        {pkg.description && (
                          <p className="mt-1.5 text-[12px] text-[var(--jdh-text-body)]">
                            {pkg.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })()}
            <section className="rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-5">
              <h2 className="text-[17px] font-bold text-[var(--jdh-text-primary)]">
                Service Areas &amp; Specializations
              </h2>
              {areasList.length > 0 && (
                <div className="mt-3">
                  <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                    Neighborhoods / Localities Covered
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {areasList.map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1 rounded-[200px] border border-[var(--jdh-border-light)] bg-[var(--jdh-surface-blue)]/50 px-3 py-1 text-[12px] font-semibold text-[var(--jdh-accent-blue-dark)]"
                      >
                        <MapPin className="h-3 w-3" />
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {keywordList.length > 0 && (
                <div className="mt-4">
                  <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                    Services &amp; Keywords
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {keywordList.map((k) => (
                      <span
                        key={k}
                        className="rounded-[4px] bg-[var(--jdh-surface-muted)] px-2.5 py-1 text-[12px] font-medium text-[var(--jdh-text-primary)]"
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-bold text-[var(--jdh-text-primary)]">
                  Verified Booking Reviews ({reviews.length})
                </h2>
                <span className="text-[12px] font-semibold text-[var(--jdh-accent-green)]">
                  100% Booking-Verified
                </span>
              </div>
              {reviews.length === 0 ? (
                <p className="mt-3 text-[14px] text-[var(--jdh-text-body)]">
                  No reviews yet. Book this service to leave the first verified review.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-[8px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-page)] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-bold text-[var(--jdh-text-primary)]">
                          {rev.user.name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--jdh-accent-green)] px-2 py-0.5 text-[11px] font-bold text-white">
                          {rev.rating}.0 ★
                        </span>
                      </div>
                      {rev.comment && (
                        <p className="mt-1.5 text-[13px] text-[var(--jdh-text-body)]">
                          {rev.comment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right 5 cols: Address, Hours & Direct Contact */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-5">
              <h2 className="text-[17px] font-bold text-[var(--jdh-text-primary)]">
                Business Location &amp; Contact
              </h2>
              <div className="mt-4 space-y-3 text-[14px] text-[var(--jdh-text-body)]">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--uc-color-3)]" />
                  <div>
                    <p className="font-semibold text-[var(--jdh-text-primary)]">Address</p>
                    <p>
                      {listing.address
                        ? `${listing.address}, ${listing.city}${listing.postalCode ? ` - ${listing.postalCode}` : ""}`
                        : `${listing.city}${listing.state ? `, ${listing.state}` : ""} (${listing.market})`}
                    </p>
                  </div>
                </div>
                {listing.businessHours && (
                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jdh-accent-green)]" />
                    <div>
                      <p className="font-semibold text-[var(--jdh-text-primary)]">Business Hours</p>
                      <p>{listing.businessHours}</p>
                    </div>
                  </div>
                )}
                {listing.contactPhone && (
                  <div className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jdh-accent-blue)]" />
                    <div>
                      <p className="font-semibold text-[var(--jdh-text-primary)]">Phone</p>
                      <a
                        href={`tel:${listing.contactPhone}`}
                        className="font-semibold text-[var(--jdh-accent-blue-dark)] hover:underline"
                      >
                        {listing.contactPhone}
                      </a>
                    </div>
                  </div>
                )}
                {listing.contactEmail && (
                  <div className="flex items-start gap-2.5">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jdh-accent-blue)]" />
                    <div>
                      <p className="font-semibold text-[var(--jdh-text-primary)]">Email</p>
                      <a
                        href={`mailto:${listing.contactEmail}`}
                        className="text-[var(--jdh-accent-blue-dark)] hover:underline"
                      >
                        {listing.contactEmail}
                      </a>
                    </div>
                  </div>
                )}
                {listing.website && (
                  <div className="flex items-start gap-2.5">
                    <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[var(--uc-color-3)]" />
                    <div>
                      <p className="font-semibold text-[var(--jdh-text-primary)]">Website</p>
                      <a
                        href={listing.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--jdh-accent-blue-dark)] hover:underline"
                      >
                        {listing.website}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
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

      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <img
            src={lightboxUrl}
            alt="Enlarged portfolio"
            className="max-h-[85vh] max-w-full rounded-[10px] object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
