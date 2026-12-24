"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BarChart3,
  Bell,
  Bookmark,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  Eye,
  Gift,
  Heart,
  HelpCircle,
  MapPin,
  Pencil,
  Receipt,
  Sparkles,
  Star,
  Ticket,
  Trash2,
  UserCheck,
} from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { computeUserProfileStrength } from "@/lib/profile-strength";
import { ServiceProgressTracker, type EnquiryUpdateItem } from "./ServiceProgressTracker";
import { AccountProfileCard } from "./AccountProfileCard";

export interface SeekerHubData {
  outgoingEnquiries: Array<{
    id: string;
    requirement: string;
    enquiryType?: string;
    preferredDate?: string | null;
    preferredSlot?: string | null;
    serviceAddress?: string | null;
    budget: string | null;
    status: string;
    createdAt?: string;
    listing: { id: string; slug?: string | null; title: string; companyName: string; city: string };
    updates?: EnquiryUpdateItem[];
  }>;
  myRegistrations: Array<{
    id: string;
    ticketCode: string;
    paymentStatus: string;
    status: string;
    createdAt?: string;
    event: {
      id: string;
      slug?: string | null;
      title: string;
      mode: string;
      city: string;
      venueOrLink: string;
      startAt: string;
      ticketPrice?: number;
      currency?: string;
    };
  }>;
  myResaleEnquiries: Array<{
    id: string;
    message: string;
    status: string;
    offer: { id: string; title: string; makerName: string; priceLabel: string };
  }>;
  createdReferrals: Array<{
    id: string;
    title: string;
    segment: string;
    market: string;
    city: string;
    rewardType: string;
    rewardValue: string;
    status: string;
  }>;
  myReviews?: Array<{
    id?: string;
    listingId: string;
    rating: number;
    comment: string;
    createdAt?: string;
    listing?: { id: string; title: string; companyName: string; city: string };
  }>;
  savedServices?: Array<{
    id: string;
    listing: {
      id: string;
      slug?: string | null;
      title: string;
      companyName: string;
      segment: string;
      city: string;
      market: string;
      priceRange: string;
      imageUrl: string | null;
      rating: number;
      reviewCount: number;
    };
  }>;
  favoriteBusinesses?: Array<{
    id: string;
    provider: {
      id: string;
      slug?: string | null;
      name: string;
      companyName: string | null;
      city: string;
      market: string;
      verificationStatus: string;
      _count: { listings: number };
    };
  }>;
  notifications?: Array<{
    id: string;
    subject: string;
    body: string;
    eventType: string;
    status: string;
    createdAt: string;
  }>;
  featuredItems?: Array<{
    id: string;
    title: string;
    itemType: string;
    url: string;
    description: string;
  }>;
  profileViews?: Array<{
    id: string;
    viewerName: string | null;
    viewerCity: string | null;
    source: string;
    createdAt: string;
  }>;
  endorsementsReceived?: Array<{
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
    };
  }>;
}

type ProfileSection =
  | "PLANS"
  | "BOOKINGS"
  | "SAVED"
  | "FAVORITES"
  | "RATINGS"
  | "TRANSACTIONS"
  | "ANALYTICS"
  | "FEATURED"
  | "NOTIFICATIONS"
  | "PROFILE"
  | "HELP";

export function SeekerProfileHub({
  user,
  data,
  onUserUpdated,
  onRefresh,
  reviewState,
}: {
  user: UserProfile;
  data: SeekerHubData;
  onUserUpdated: (u: UserProfile) => void;
  onRefresh: () => void;
  reviewState: {
    reviewingListingId: string | null;
    setReviewingListingId: (id: string | null) => void;
    reviewRating: number;
    setReviewRating: (r: number) => void;
    reviewComment: string;
    setReviewComment: (c: string) => void;
    reviewSaving: boolean;
    submitReview: (listingId: string) => void;
  };
}) {
  const [section, setSection] = useState<ProfileSection>("PLANS");
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("section")?.toUpperCase();
    if (
      s === "PLANS" ||
      s === "BOOKINGS" ||
      s === "SAVED" ||
      s === "FAVORITES" ||
      s === "RATINGS" ||
      s === "TRANSACTIONS" ||
      s === "ANALYTICS" ||
      s === "FEATURED" ||
      s === "NOTIFICATIONS" ||
      s === "PROFILE" ||
      s === "HELP"
    ) {
      setSection(s);
    }
  }, []);

  const upcomingPlans = useMemo(() => {
    const items: Array<{
      id: string;
      kind: "APPOINTMENT" | "EVENT";
      title: string;
      subtitle: string;
      dateLabel: string;
      sortTime: number;
      badge: string;
      href?: string;
    }> = [];

    for (const oe of data.outgoingEnquiries) {
      if (oe.status === "CLOSED_LOST") continue;
      if (oe.preferredDate || oe.enquiryType === "APPOINTMENT") {
        const ts = oe.preferredDate ? Date.parse(oe.preferredDate) : Date.now();
        items.push({
          id: `enq-${oe.id}`,
          kind: "APPOINTMENT",
          title: `${oe.listing.companyName} — ${oe.listing.title}`,
          subtitle: oe.requirement,
          dateLabel: [oe.preferredDate, oe.preferredSlot].filter(Boolean).join(" · ") || "Scheduled (awaiting slot confirmation)",
          sortTime: Number.isNaN(ts) ? Date.now() : ts,
          badge: oe.status,
          href: `/business/${oe.listing.slug || oe.listing.id}`,
        });
      }
    }

    for (const reg of data.myRegistrations) {
      const ts = Date.parse(reg.event.startAt);
      items.push({
        id: `evt-${reg.id}`,
        kind: "EVENT",
        title: reg.event.title,
        subtitle: `${reg.event.mode} · ${reg.event.city} · ${reg.event.venueOrLink}`,
        dateLabel: new Date(reg.event.startAt).toLocaleString(),
        sortTime: Number.isNaN(ts) ? Date.now() : ts,
        badge: `Pass ${reg.ticketCode}`,
        href: "/events",
      });
    }

    return items.sort((a, b) => a.sortTime - b.sortTime);
  }, [data.outgoingEnquiries, data.myRegistrations]);

  const savedList = data.savedServices ?? [];
  const favList = data.favoriteBusinesses ?? [];
  const reviewsList = data.myReviews ?? [];
  const notifList = data.notifications ?? [];
  const featuredList = data.featuredItems ?? [];
  const viewLogs = data.profileViews ?? [];
  const endorsementsList = data.endorsementsReceived ?? [];
  const isProvider = user.role !== "SEEKER";
  const profileStrength = useMemo(() => computeUserProfileStrength(user), [user]);

  const [featTitle, setFeatTitle] = useState("");
  const [featType, setFeatType] = useState<"LINK" | "CASE_STUDY" | "BROCHURE">("CASE_STUDY");
  const [featUrl, setFeatUrl] = useState("");
  const [featDesc, setFeatDesc] = useState("");
  const [featSaving, setFeatSaving] = useState(false);

  async function addFeaturedItem(e: React.FormEvent) {
    e.preventDefault();
    if (!featTitle.trim() || !featUrl.trim()) return;
    setFeatSaving(true);
    try {
      const res = await fetch("/api/featured-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: featTitle,
          itemType: featType,
          url: featUrl,
          description: featDesc,
        }),
      });
      if (res.ok) {
        setFeatTitle("");
        setFeatUrl("");
        setFeatDesc("");
        onRefresh();
      }
    } finally {
      setFeatSaving(false);
    }
  }

  async function deleteFeaturedItem(id: string) {
    await fetch(`/api/featured-items?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    onRefresh();
  }

  async function removeSavedService(listingId: string) {
    setRemovingId(listingId);
    try {
      await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "SAVED_SERVICE", listingId }),
      });
      onRefresh();
    } finally {
      setRemovingId(null);
    }
  }

  async function removeFavoriteBusiness(providerId: string) {
    setRemovingId(providerId);
    try {
      await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "FAVORITE_BUSINESS", providerId }),
      });
      onRefresh();
    } finally {
      setRemovingId(null);
    }
  }

  const menuItems: Array<{
    id: ProfileSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: "PLANS", label: "My Plans & Schedule", icon: CalendarClock, count: upcomingPlans.length },
    { id: "BOOKINGS", label: "My Bookings", icon: ClipboardList, count: data.outgoingEnquiries.length },
    { id: "SAVED", label: "Saved Services", icon: Bookmark, count: savedList.length },
    { id: "FAVORITES", label: "Favorite Businesses", icon: Heart, count: favList.length },
    { id: "RATINGS", label: "My Ratings & Reviews", icon: Star, count: reviewsList.length },
    {
      id: "TRANSACTIONS",
      label: "Transactions & History",
      icon: Receipt,
      count: data.myRegistrations.length + data.outgoingEnquiries.length,
    },
    ...(isProvider
      ? [
          {
            id: "ANALYTICS" as const,
            label: "Visitor Insights & Endorsements",
            icon: BarChart3,
            count: viewLogs.length,
          },
          {
            id: "FEATURED" as const,
            label: "Featured Showcase",
            icon: Sparkles,
            count: featuredList.length,
          },
        ]
      : []),
    { id: "NOTIFICATIONS", label: "Notifications", icon: Bell, count: notifList.length },
    { id: "PROFILE", label: "Edit Profile & Addresses", icon: UserCheck },
    { id: "HELP", label: "Help Center", icon: HelpCircle },
  ];

  return (
    <div className="font-uc space-y-6">
      {/* Quick Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setSection("PLANS")}
          className="rounded-[10px] border border-[var(--uc-color-6)] border-l-4 border-l-[var(--uc-color-3)] bg-[var(--uc-color-8)] p-4 text-left shadow-2xs transition-shadow hover:shadow-sm"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
            Upcoming Plans
          </p>
          <p className="mt-1 text-[24px] font-bold text-[var(--uc-color-1)]">
            {upcomingPlans.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setSection("BOOKINGS")}
          className="rounded-[10px] border border-[var(--uc-color-6)] border-l-4 border-l-[var(--jdh-accent-blue)] bg-[var(--uc-color-8)] p-4 text-left shadow-2xs transition-shadow hover:shadow-sm"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
            Total Bookings
          </p>
          <p className="mt-1 text-[24px] font-bold text-[var(--jdh-accent-blue-dark)]">
            {data.outgoingEnquiries.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setSection("SAVED")}
          className="rounded-[10px] border border-[var(--uc-color-6)] border-l-4 border-l-[var(--jdh-accent-orange)] bg-[var(--uc-color-8)] p-4 text-left shadow-2xs transition-shadow hover:shadow-sm"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
            Saved Services
          </p>
          <p className="mt-1 text-[24px] font-bold text-[var(--jdh-accent-orange)]">
            {savedList.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setSection("FAVORITES")}
          className="rounded-[10px] border border-[var(--uc-color-6)] border-l-4 border-l-[var(--bms-accent)] bg-[var(--uc-color-8)] p-4 text-left shadow-2xs transition-shadow hover:shadow-sm"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
            Favorite Businesses
          </p>
          <p className="mt-1 text-[24px] font-bold text-[var(--bms-accent)]">
            {favList.length}
          </p>
        </button>
      </div>

      {/* Profile Strength Meter (LinkedIn All-Star inspired) */}
      <div className="rounded-[12px] border border-[var(--uc-color-5)] bg-gradient-to-r from-[#F7F4FF] via-white to-[#EEF4FF] p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[var(--uc-color-3)] text-white">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[14px] font-bold text-[var(--uc-color-1)]">
                  Profile Strength: {profileStrength.score}%
                </p>
                <span className="rounded-[200px] bg-[var(--uc-color-3)] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {profileStrength.level}
                </span>
              </div>
              <p className="text-[12px] text-[var(--uc-color-4)]">
                {profileStrength.missingTips.length > 0
                  ? `Next step: ${profileStrength.missingTips.slice(0, 2).join(" · ")}`
                  : "All-Star profile achieved — maximum visibility & trust!"}
              </p>
            </div>
          </div>
          {profileStrength.score < 100 && (
            <button
              type="button"
              onClick={() => setSection("PROFILE")}
              className="rounded-[6px] bg-[var(--uc-color-3)] px-3.5 py-1.5 text-[12px] font-bold text-white hover:opacity-95"
            >
              Complete Profile →
            </button>
          )}
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--uc-color-7)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[var(--uc-color-3)] to-[var(--jdh-accent-green)] transition-all duration-300"
            style={{ width: `${profileStrength.score}%` }}
          />
        </div>
      </div>

      {/* Urban Company style Top Profile Header + Refer & Earn Banner */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex items-center justify-between gap-4 rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 shadow-2xs lg:col-span-7">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--jd-bg-blog-card-3)] text-[20px] font-bold text-[var(--uc-color-3)]">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                user.name.slice(0, 1).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-[20px] font-bold text-[var(--uc-color-1)]">
                  {user.name}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-[200px] px-2.5 py-0.5 text-[11px] font-bold ${
                    user.verificationStatus === "VERIFIED"
                      ? "bg-[#EEFBF0] text-[var(--jdh-accent-green)]"
                      : "bg-[var(--jd-bg-light-blues)] text-[var(--jd-text-timer-countdown)]"
                  }`}
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {user.verificationStatus === "VERIFIED"
                    ? user.role === "SEEKER"
                      ? "Verified Customer"
                      : "Verified Provider"
                    : user.role === "SEEKER"
                      ? "Customer Account"
                      : "Provider Account"}
                </span>
              </div>
              {user.headline && (
                <p className="mt-0.5 truncate text-[13px] font-semibold text-[var(--uc-color-3)]">
                  {user.headline}
                </p>
              )}
              <p className="mt-0.5 truncate text-[13px] text-[var(--uc-color-4)]">
                {user.phone ? `${user.phone} · ` : ""}
                {user.email}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-[var(--uc-color-2)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--uc-color-3)]" />
                {user.address ? `${user.address}, ` : ""}
                {user.city} ({user.market})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSection("PROFILE")}
            title="Edit Profile & Addresses"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--uc-color-6)] text-[var(--uc-color-1)] hover:bg-[var(--uc-color-7)]"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>

        {/* Refer & Earn Promo Card (Urban Company style) */}
        <Link
          href="/services/referrals"
          className="group flex items-center justify-between gap-4 rounded-[12px] border border-[var(--uc-color-5)] bg-gradient-to-r from-[#F7F3FF] to-[#EEF4FF] p-5 transition-shadow hover:shadow-sm lg:col-span-5"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[var(--uc-color-3)] text-white shadow-xs">
              <Gift className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[15px] font-bold text-[var(--uc-color-1)]">
                Refer &amp; Earn Partner Rewards
              </p>
              <p className="text-[12px] text-[var(--uc-color-2)]">
                Pass verified B2B/B2C requirements and track your reward hops
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--uc-color-3)] transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* Main Two-Column Profile Hub */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 4 cols: Urban Company + Justdial Clean Menu */}
        <aside className="lg:col-span-4">
          <nav
            aria-label="User profile sections"
            className="overflow-hidden rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] divide-y divide-[var(--uc-color-7)]"
          >
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors ${
                    active
                      ? "bg-[#F5F1FF] text-[var(--uc-color-3)]"
                      : "text-[var(--uc-color-1)] hover:bg-[var(--jdh-bg-page)]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 ${
                        active ? "text-[var(--uc-color-3)]" : "text-[var(--uc-color-2)]"
                      }`}
                    />
                    <span className="text-[14px] font-semibold">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    {typeof item.count === "number" && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          active
                            ? "bg-[var(--uc-color-3)] text-white"
                            : "bg-[var(--uc-color-7)] text-[var(--uc-color-2)]"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-[var(--uc-color-4)]" />
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right 8 cols: Active Section Panel */}
        <div className="lg:col-span-8">
          {section === "PLANS" && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--uc-color-7)] pb-3.5">
                <div>
                  <h3 className="text-[18px] font-bold text-[var(--uc-color-1)]">
                    My Plans &amp; Upcoming Schedule
                  </h3>
                  <p className="text-[12px] text-[var(--uc-color-4)]">
                    Scheduled service appointments and registered networking events
                  </p>
                </div>
                <Link
                  href="/explore"
                  className="rounded-[6px] bg-[var(--uc-color-3)] px-3 py-1.5 text-[12px] font-semibold text-white hover:opacity-95"
                >
                  + Book Service
                </Link>
              </div>

              {upcomingPlans.length === 0 ? (
                <div className="mt-5 rounded-[10px] border border-dashed border-[var(--uc-color-6)] bg-[var(--jdh-bg-page)] p-8 text-center">
                  <CalendarClock className="mx-auto h-8 w-8 text-[var(--uc-color-3)]" />
                  <p className="mt-2 text-[15px] font-bold text-[var(--uc-color-1)]">
                    No upcoming plans scheduled yet
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--uc-color-4)]">
                    Book an appointment or register for an upcoming networking event to see your schedule here.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {upcomingPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--uc-color-7)] p-4 hover:border-[var(--uc-color-5)]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-[200px] px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              plan.kind === "EVENT"
                                ? "bg-[#FFF1F3] text-[var(--bms-accent)]"
                                : "bg-[#F5F1FF] text-[var(--uc-color-3)]"
                            }`}
                          >
                            {plan.kind === "EVENT" ? "Networking Event" : "Appointment"}
                          </span>
                          <span className="text-[12px] font-semibold text-[var(--jdh-accent-blue-dark)]">
                            {plan.dateLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-[15px] font-bold text-[var(--uc-color-1)]">
                          {plan.title}
                        </p>
                        <p className="truncate text-[13px] text-[var(--uc-color-4)]">
                          {plan.subtitle}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-[4px] bg-[var(--jd-bg-light-blues)] px-2.5 py-1 text-[11px] font-bold text-[var(--jd-text-timer-countdown)]">
                          {plan.badge}
                        </span>
                        {plan.href && (
                          <Link
                            href={plan.href}
                            className="rounded-[6px] border border-[var(--uc-color-6)] px-2.5 py-1 text-[12px] font-semibold text-[var(--uc-color-1)] hover:bg-[var(--uc-color-7)]"
                          >
                            View →
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === "BOOKINGS" && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6">
              <h3 className="border-b border-[var(--uc-color-7)] pb-3.5 text-[18px] font-bold text-[var(--uc-color-1)]">
                My Bookings &amp; Live Tracking ({data.outgoingEnquiries.length})
              </h3>
              {data.outgoingEnquiries.length === 0 ? (
                <p className="mt-4 text-[14px] text-[var(--uc-color-4)]">
                  You have not booked any appointments or contacted providers yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.outgoingEnquiries.map((oe) => {
                    const existingReview = reviewsList.find(
                      (r) => r.listingId === oe.listing.id
                    );
                    const isReviewing = reviewState.reviewingListingId === oe.listing.id;
                    return (
                      <div
                        key={oe.id}
                        className="rounded-[10px] border border-[var(--uc-color-7)] bg-[var(--uc-color-8)] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link
                            href={`/business/${oe.listing.slug || oe.listing.id}`}
                            className="text-[15px] font-bold text-[var(--uc-color-1)] hover:text-[var(--uc-color-3)] hover:underline"
                          >
                            {oe.listing.companyName} — {oe.listing.title}
                          </Link>
                          <span className="rounded-[4px] bg-[var(--jd-bg-light-blues)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--jd-text-timer-countdown)]">
                            {oe.status}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] text-[var(--uc-color-2)]">
                          {oe.requirement}
                        </p>

                        <ServiceProgressTracker
                          enquiryId={oe.id}
                          status={oe.status}
                          updates={oe.updates}
                          viewerRole="SEEKER"
                          onUpdated={onRefresh}
                        />

                        <div className="mt-3 border-t border-[var(--uc-color-7)] pt-2.5">
                          {existingReview ? (
                            <p className="text-[12px] font-semibold text-[var(--jd-bg-green)]">
                              Verified review submitted: {existingReview.rating}/5 ★
                              {existingReview.comment ? ` — "${existingReview.comment}"` : ""}
                            </p>
                          ) : isReviewing ? (
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[12px] font-semibold text-[var(--uc-color-1)]">
                                  Rating:
                                </span>
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => reviewState.setReviewRating(star)}
                                    className={`rounded-[4px] px-2.5 py-1 text-[12px] font-bold ${
                                      reviewState.reviewRating >= star
                                        ? "bg-[var(--jd-bg-green)] text-white"
                                        : "border border-[var(--uc-color-6)] text-[var(--uc-color-2)]"
                                    }`}
                                  >
                                    {star} ★
                                  </button>
                                ))}
                              </div>
                              <input
                                type="text"
                                value={reviewState.reviewComment}
                                onChange={(e) => reviewState.setReviewComment(e.target.value)}
                                placeholder="Share your experience with this service..."
                                className="w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-1.5 text-[13px] text-[var(--uc-color-1)]"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={reviewState.reviewSaving}
                                  onClick={() => reviewState.submitReview(oe.listing.id)}
                                  className="rounded-[4px] bg-[var(--uc-color-3)] px-3 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50"
                                >
                                  {reviewState.reviewSaving ? "Submitting..." : "Submit Review"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => reviewState.setReviewingListingId(null)}
                                  className="text-[12px] font-semibold text-[var(--uc-color-4)] hover:underline"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                reviewState.setReviewingListingId(oe.listing.id);
                                reviewState.setReviewRating(5);
                                reviewState.setReviewComment("");
                              }}
                              className="rounded-[4px] border border-[var(--uc-color-3)] px-3 py-1 text-[12px] font-semibold text-[var(--uc-color-3)] hover:bg-[var(--jd-bg-light-blues)]"
                            >
                              Rate &amp; Review Service
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {section === "SAVED" && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6">
              <h3 className="border-b border-[var(--uc-color-7)] pb-3.5 text-[18px] font-bold text-[var(--uc-color-1)]">
                Saved Services ({savedList.length})
              </h3>
              {savedList.length === 0 ? (
                <div className="mt-5 rounded-[10px] border border-dashed border-[var(--uc-color-6)] bg-[var(--jdh-bg-page)] p-8 text-center">
                  <Bookmark className="mx-auto h-8 w-8 text-[var(--uc-color-3)]" />
                  <p className="mt-2 text-[14px] font-semibold text-[var(--uc-color-1)]">
                    No saved services yet
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--uc-color-4)]">
                    Click the Bookmark icon on any service card to save it for later.
                  </p>
                  <Link
                    href="/explore"
                    className="mt-4 inline-flex items-center gap-1 rounded-[6px] bg-[var(--uc-color-3)] px-4 py-2 text-[13px] font-semibold text-white"
                  >
                    <span>Explore services</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {savedList.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-col justify-between rounded-[10px] border border-[var(--uc-color-7)] p-4"
                    >
                      <div>
                        <span className="rounded-[4px] bg-[var(--jdh-surface-blue)] px-2 py-0.5 text-[11px] font-bold text-[var(--jdh-accent-blue-dark)]">
                          {s.listing.segment} · {s.listing.city}
                        </span>
                        <Link
                          href={`/business/${s.listing.slug || s.listing.id}`}
                          className="mt-2 block text-[15px] font-bold text-[var(--uc-color-1)] hover:text-[var(--uc-color-3)] hover:underline"
                        >
                          {s.listing.title}
                        </Link>
                        <p className="text-[13px] font-semibold text-[var(--uc-color-2)]">
                          {s.listing.companyName}
                        </p>
                        <p className="mt-1 text-[12px] font-bold text-[var(--jdh-accent-green)]">
                          {s.listing.priceRange}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-[var(--uc-color-7)] pt-2.5">
                        <Link
                          href={`/business/${s.listing.slug || s.listing.id}`}
                          className="text-[12px] font-bold text-[var(--uc-color-3)] hover:underline"
                        >
                          View &amp; Book →
                        </Link>
                        <button
                          type="button"
                          disabled={removingId === s.listing.id}
                          onClick={() => void removeSavedService(s.listing.id)}
                          className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--color-error)] hover:underline disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === "FAVORITES" && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6">
              <h3 className="border-b border-[var(--uc-color-7)] pb-3.5 text-[18px] font-bold text-[var(--uc-color-1)]">
                Favorite Businesses ({favList.length})
              </h3>
              {favList.length === 0 ? (
                <div className="mt-5 rounded-[10px] border border-dashed border-[var(--uc-color-6)] bg-[var(--jdh-bg-page)] p-8 text-center">
                  <Heart className="mx-auto h-8 w-8 text-[var(--bms-accent)]" />
                  <p className="mt-2 text-[14px] font-semibold text-[var(--uc-color-1)]">
                    No favorite businesses yet
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--uc-color-4)]">
                    Tap the Heart icon on any business profile to keep your trusted partners handy.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {favList.map((f) => (
                    <div
                      key={f.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--uc-color-7)] p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/provider/${f.provider.slug || f.provider.id}`}
                            className="text-[15px] font-bold text-[var(--uc-color-1)] hover:text-[var(--uc-color-3)] hover:underline"
                          >
                            {f.provider.companyName || f.provider.name}
                          </Link>
                          {f.provider.verificationStatus === "VERIFIED" && (
                            <BadgeCheck className="h-4 w-4 text-[var(--jdh-accent-green)]" />
                          )}
                        </div>
                        <p className="text-[12px] text-[var(--uc-color-4)]">
                          {f.provider.city} ({f.provider.market}) · {f.provider._count.listings} active services
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/provider/${f.provider.slug || f.provider.id}`}
                          className="rounded-[6px] bg-[var(--uc-color-3)] px-3 py-1.5 text-[12px] font-semibold text-white"
                        >
                          View Profile
                        </Link>
                        <button
                          type="button"
                          disabled={removingId === f.provider.id}
                          onClick={() => void removeFavoriteBusiness(f.provider.id)}
                          className="text-[12px] font-semibold text-[var(--color-error)] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === "RATINGS" && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6">
              <h3 className="border-b border-[var(--uc-color-7)] pb-3.5 text-[18px] font-bold text-[var(--uc-color-1)]">
                My Ratings &amp; Verified Reviews ({reviewsList.length})
              </h3>
              {reviewsList.length === 0 ? (
                <p className="mt-4 text-[14px] text-[var(--uc-color-4)]">
                  You have not submitted any verified reviews yet. Book a service in My Bookings to rate it.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {reviewsList.map((rev, idx) => (
                    <div
                      key={rev.id ?? `${rev.listingId}-${idx}`}
                      className="rounded-[10px] border border-[var(--uc-color-7)] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/business/${rev.listingId}`}
                          className="text-[15px] font-bold text-[var(--uc-color-1)] hover:underline"
                        >
                          {rev.listing ? `${rev.listing.companyName} — ${rev.listing.title}` : "Service Review"}
                        </Link>
                        <span className="rounded-[4px] bg-[var(--jdh-accent-green)] px-2.5 py-0.5 text-[12px] font-bold text-white">
                          {rev.rating}.0 ★
                        </span>
                      </div>
                      {rev.comment && (
                        <p className="mt-1.5 text-[13px] text-[var(--uc-color-2)]">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === "TRANSACTIONS" && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6">
              <h3 className="border-b border-[var(--uc-color-7)] pb-3.5 text-[18px] font-bold text-[var(--uc-color-1)]">
                Transactions &amp; Activity History
              </h3>
              <div className="mt-4 space-y-4">
                <div>
                  <h4 className="text-[13px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
                    Event Ticket Passes ({data.myRegistrations.length})
                  </h4>
                  {data.myRegistrations.length === 0 ? (
                    <p className="mt-1.5 text-[13px] text-[var(--uc-color-4)]">
                      No event ticket transactions yet.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {data.myRegistrations.map((reg) => (
                        <div
                          key={reg.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--uc-color-7)] p-3 text-[13px]"
                        >
                          <div>
                            <p className="font-bold text-[var(--uc-color-1)]">{reg.event.title}</p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">
                              {reg.event.mode} · {reg.event.city} · Status: {reg.paymentStatus}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[var(--uc-color-1)]">
                              {reg.event.ticketPrice && reg.event.ticketPrice > 0
                                ? `${reg.event.currency ?? "INR"} ${reg.event.ticketPrice}`
                                : "Free Pass"}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#FFF1F3] px-2 py-0.5 text-[11px] font-bold text-[var(--bms-accent)]">
                              <Ticket className="h-3 w-3" />
                              {reg.ticketCode}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-[13px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
                    Service &amp; Resale Requests ({data.outgoingEnquiries.length + data.myResaleEnquiries.length})
                  </h4>
                  <div className="mt-2 space-y-2">
                    {data.outgoingEnquiries.map((oe) => (
                      <div
                        key={oe.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--uc-color-7)] p-3 text-[13px]"
                      >
                        <div>
                          <p className="font-bold text-[var(--uc-color-1)]">
                            {oe.listing.companyName} — {oe.listing.title}
                          </p>
                          <p className="text-[12px] text-[var(--uc-color-4)]">
                            Budget: {oe.budget || "On request"} · Type: {oe.enquiryType ?? "ENQUIRY"}
                          </p>
                        </div>
                        <span className="rounded-[4px] bg-[var(--jd-bg-light-blues)] px-2 py-0.5 text-[11px] font-bold text-[var(--jd-text-timer-countdown)]">
                          {oe.status}
                        </span>
                      </div>
                    ))}
                    {data.myResaleEnquiries.map((re) => (
                      <div
                        key={re.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--uc-color-7)] bg-[#FFF7F3]/50 p-3 text-[13px]"
                      >
                        <div>
                          <p className="font-bold text-[var(--uc-color-1)]">
                            Resale: {re.offer.title} ({re.offer.makerName})
                          </p>
                          <p className="text-[12px] text-[var(--uc-color-4)]">{re.message}</p>
                        </div>
                        <span className="font-bold text-[var(--jdh-accent-burnt)]">
                          {re.offer.priceLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {section === "ANALYTICS" && isProvider && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6 space-y-5">
              <div className="border-b border-[var(--uc-color-7)] pb-3.5">
                <h3 className="text-[18px] font-bold text-[var(--uc-color-1)]">
                  Visitor Insights &amp; Partner Endorsements
                </h3>
                <p className="text-[12px] text-[var(--uc-color-4)]">
                  See who viewed your public profile, where traffic came from, and partner recommendations
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-[8px] bg-[var(--jdh-bg-page)] p-3.5 text-center">
                  <p className="text-[22px] font-bold text-[var(--uc-color-3)]">
                    {viewLogs.length}
                  </p>
                  <p className="text-[11px] font-semibold text-[var(--uc-color-4)]">
                    Tracked Visits
                  </p>
                </div>
                <div className="rounded-[8px] bg-[var(--jdh-bg-page)] p-3.5 text-center">
                  <p className="text-[22px] font-bold text-[var(--jdh-accent-blue-dark)]">
                    {viewLogs.filter((v) => v.source === "SEARCH").length}
                  </p>
                  <p className="text-[11px] font-semibold text-[var(--uc-color-4)]">
                    From Search
                  </p>
                </div>
                <div className="rounded-[8px] bg-[var(--jdh-bg-page)] p-3.5 text-center">
                  <p className="text-[22px] font-bold text-[var(--jdh-accent-green)]">
                    {endorsementsList.length}
                  </p>
                  <p className="text-[11px] font-semibold text-[var(--uc-color-4)]">
                    Partner Endorsements
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-[13px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
                  Recent Profile Visitors
                </h4>
                {viewLogs.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[var(--uc-color-4)]">
                    No profile visits logged yet. Share your `/provider/{user.slug || user.id}` link!
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {viewLogs.slice(0, 10).map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between rounded-[8px] border border-[var(--uc-color-7)] px-3.5 py-2.5 text-[13px]"
                      >
                        <div className="flex items-center gap-2">
                          <Eye className="h-4 w-4 text-[var(--uc-color-3)]" />
                          <span className="font-semibold text-[var(--uc-color-1)]">
                            {v.viewerName || "Guest Visitor"}
                          </span>
                          {v.viewerCity && (
                            <span className="text-[12px] text-[var(--uc-color-4)]">
                              · {v.viewerCity}
                            </span>
                          )}
                        </div>
                        <span className="rounded-[4px] bg-[var(--jd-bg-light-blues)] px-2 py-0.5 text-[11px] font-bold text-[var(--jd-text-timer-countdown)]">
                          {v.source}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {section === "FEATURED" && isProvider && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6 space-y-5">
              <div className="border-b border-[var(--uc-color-7)] pb-3.5">
                <h3 className="text-[18px] font-bold text-[var(--uc-color-1)]">
                  Featured Portfolio &amp; Links ({featuredList.length})
                </h3>
                <p className="text-[12px] text-[var(--uc-color-4)]">
                  Pin case studies, brochures, or portfolio links at the top of your public `/provider/{user.slug || user.id}` page
                </p>
              </div>

              <form onSubmit={addFeaturedItem} className="grid gap-3 rounded-[10px] border border-[var(--uc-color-7)] bg-[var(--jdh-bg-page)] p-4 sm:grid-cols-2">
                <input
                  required
                  placeholder="Title (e.g. Pune Tech Park Fit-Out Case Study)"
                  value={featTitle}
                  onChange={(e) => setFeatTitle(e.target.value)}
                  className="rounded-[6px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px]"
                />
                <select
                  value={featType}
                  onChange={(e) => setFeatType(e.target.value as "LINK" | "CASE_STUDY" | "BROCHURE")}
                  className="rounded-[6px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px]"
                >
                  <option value="CASE_STUDY">Case Study</option>
                  <option value="BROCHURE">Brochure / PDF</option>
                  <option value="LINK">Portfolio Link</option>
                </select>
                <input
                  required
                  type="url"
                  placeholder="URL (https://...)"
                  value={featUrl}
                  onChange={(e) => setFeatUrl(e.target.value)}
                  className="rounded-[6px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px] sm:col-span-2"
                />
                <input
                  placeholder="Short description (optional)"
                  value={featDesc}
                  onChange={(e) => setFeatDesc(e.target.value)}
                  className="rounded-[6px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px]"
                />
                <button
                  type="submit"
                  disabled={featSaving}
                  className="rounded-[6px] bg-[var(--uc-color-3)] px-4 py-2 text-[13px] font-bold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {featSaving ? "Pinning..." : "+ Pin to Featured"}
                </button>
              </form>

              <div className="space-y-2.5">
                {featuredList.map((fi) => (
                  <div
                    key={fi.id}
                    className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--uc-color-7)] p-3.5"
                  >
                    <div className="min-w-0">
                      <span className="rounded-[4px] bg-[#F5F1FF] px-2 py-0.5 text-[10px] font-bold text-[var(--uc-color-3)]">
                        {fi.itemType}
                      </span>
                      <p className="mt-1 truncate text-[14px] font-bold text-[var(--uc-color-1)]">
                        {fi.title}
                      </p>
                      <a
                        href={fi.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate text-[12px] text-[var(--jdh-accent-blue-dark)] hover:underline"
                      >
                        {fi.url}
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteFeaturedItem(fi.id)}
                      className="text-[12px] font-semibold text-[var(--color-error)] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {section === "NOTIFICATIONS" && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6">
              <h3 className="border-b border-[var(--uc-color-7)] pb-3.5 text-[18px] font-bold text-[var(--uc-color-1)]">
                Notifications &amp; Email Alerts ({notifList.length})
              </h3>
              {notifList.length === 0 ? (
                <p className="mt-4 text-[14px] text-[var(--uc-color-4)]">
                  No notifications recorded yet. Booking confirmations, event tickets, and KYC updates appear here.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {notifList.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-[8px] border border-[var(--uc-color-7)] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[14px] font-bold text-[var(--uc-color-1)]">{n.subject}</p>
                        <span className="text-[11px] text-[var(--uc-color-4)]">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12px] text-[var(--uc-color-2)]">
                        {n.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {section === "PROFILE" && (
            <AccountProfileCard user={user} onUpdated={onUserUpdated} />
          )}

          {section === "HELP" && (
            <section className="rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 sm:p-6 space-y-4">
              <h3 className="border-b border-[var(--uc-color-7)] pb-3.5 text-[18px] font-bold text-[var(--uc-color-1)]">
                Lead Orbit Help Center
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[10px] border border-[var(--uc-color-7)] p-4">
                  <p className="text-[14px] font-bold text-[var(--uc-color-1)]">
                    How Booking Tracking Works
                  </p>
                  <p className="mt-1 text-[12px] leading-[18px] text-[var(--uc-color-4)]">
                    Open &ldquo;My Bookings&rdquo; to view live milestone updates from your service provider and post messages directly on your service timeline.
                  </p>
                </div>
                <div className="rounded-[10px] border border-[var(--uc-color-7)] p-4">
                  <p className="text-[14px] font-bold text-[var(--uc-color-1)]">
                    Verified Booking Reviews
                  </p>
                  <p className="mt-1 text-[12px] leading-[18px] text-[var(--uc-color-4)]">
                    Only customers who have booked or enquired with a verified provider can submit a rating, preventing fake or duplicate reviews.
                  </p>
                </div>
              </div>
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 rounded-[7px] bg-[var(--uc-color-3)] px-4 py-2 text-[13px] font-semibold text-white"
              >
                <span>Back to Marketplace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
