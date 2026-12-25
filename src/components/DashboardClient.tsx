"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  GitBranch,
  Inbox,
  Package,
  Plus,
  Share2,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { COUNTRIES } from "@/lib/countries";
import { computeProfileCompleteness } from "@/lib/gmb-ranking";
import { computeUserProfileStrength } from "@/lib/profile-strength";
import { AuthModal } from "./AuthModal";
import { ServiceProgressTracker, type EnquiryUpdateItem } from "./ServiceProgressTracker";
import { AccountProfileCard } from "./AccountProfileCard";
import { SeekerProfileHub, type SeekerHubData } from "./SeekerProfileHub";

interface DashboardData {
  user: UserProfile;
  myListings: Array<{
    id: string;
    slug?: string | null;
    title: string;
    companyName: string;
    segment: string;
    audience: string;
    market: string;
    city: string;
    priceRange: string;
    imageUrl?: string | null;
    galleryUrlsJson?: string | null;
    avgResponseMinutes?: number | null;
    isFeatured?: boolean;
    viewCount?: number;
    _count: { enquiries: number };
  }>;
  incomingEnquiries: Array<{
    id: string;
    senderName: string;
    senderEmail: string;
    senderPhone: string | null;
    requirement: string;
    enquiryType?: string;
    preferredDate?: string | null;
    budget: string | null;
    status: string;
    notes?: string | null;
    providerTags?: string | null;
    firstResponseMinutes?: number | null;
    listing: { id: string; title: string };
    updates?: EnquiryUpdateItem[];
  }>;
  outgoingEnquiries: Array<{
    id: string;
    requirement: string;
    enquiryType?: string;
    preferredDate?: string | null;
    budget: string | null;
    status: string;
    listing: { id: string; title: string; companyName: string; city: string };
    updates?: EnquiryUpdateItem[];
  }>;
  organizedEvents: Array<{
    id: string;
    slug?: string | null;
    title: string;
    mode: string;
    market: string;
    city: string;
    startAt: string;
    capacity: number;
    ticketPrice: number;
    currency: string;
    _count: { registrations: number };
  }>;
  myRegistrations: Array<{
    id: string;
    ticketCode: string;
    paymentStatus: string;
    status: string;
    event: {
      id: string;
      title: string;
      mode: string;
      city: string;
      venueOrLink: string;
      startAt: string;
    };
  }>;
  myResaleOffers: Array<{
    id: string;
    slug?: string | null;
    title: string;
    makerName: string;
    offerType: string;
    market: string;
    city: string;
    priceLabel: string;
    enquiries: Array<{
      id: string;
      buyerName: string;
      buyerEmail: string;
      message: string;
      status: string;
    }>;
  }>;
  myResaleEnquiries: Array<{
    id: string;
    message: string;
    status: string;
    offer: { id: string; title: string; makerName: string; priceLabel: string };
  }>;
  createdReferrals: Array<{
    id: string;
    slug?: string | null;
    title: string;
    segment: string;
    market: string;
    city: string;
    rewardType: string;
    rewardValue: string;
    status: string;
    assignee: { id: string; name: string; email: string } | null;
    hops: Array<{
      id: string;
      toName: string;
      toEmail: string;
      note: string | null;
    }>;
  }>;
  assignedReferrals: Array<{
    id: string;
    slug?: string | null;
    title: string;
    requirement: string;
    segment: string;
    market: string;
    city: string;
    rewardType: string;
    rewardValue: string;
    status: string;
    creator: { id: string; name: string; email: string };
    hops: Array<{
      id: string;
      toName: string;
      toEmail: string;
      note: string | null;
    }>;
  }>;
  myReviews?: Array<{
    id?: string;
    listingId: string;
    rating: number;
    comment: string;
    createdAt?: string;
    listing?: { id: string; title: string; companyName: string; city: string };
  }>;
  savedServices?: SeekerHubData["savedServices"];
  favoriteBusinesses?: SeekerHubData["favoriteBusinesses"];
  notifications?: SeekerHubData["notifications"];
}

type DashTab = "LEAD_GEN" | "NETWORKING" | "RESELLING" | "REFER" | "PROFILE";

export function DashboardClient({
  initialUser,
}: {
  initialUser: UserProfile | null;
}) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [data, setData] = useState<DashboardData | null>(null);
  const [tab, setTab] = useState<DashTab>("LEAD_GEN");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab")?.toUpperCase();
    if (
      t === "LEAD_GEN" ||
      t === "NETWORKING" ||
      t === "RESELLING" ||
      t === "REFER" ||
      t === "PROFILE"
    ) {
      setTab(t);
    }
  }, []);
  const [loading, setLoading] = useState(Boolean(initialUser));
  const [authOpen, setAuthOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reviewingListingId, setReviewingListingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);

  async function submitReview(listingId: string) {
    setReviewSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to submit review.");
        return;
      }
      setFeedback("Thank you! Your verified booking review has been counted.");
      setReviewingListingId(null);
      setReviewComment("");
      setReviewRating(5);
      void loadDashboard();
    } finally {
      setReviewSaving(false);
    }
  }

  // Create form states
  const [listingForm, setListingForm] = useState({
    title: "",
    companyName: initialUser?.companyName ?? "",
    segment: "IT & Software",
    audience: "BOTH",
    market: initialUser?.market ?? "IN",
    city: initialUser?.city ?? "",
    state: "",
    address: "",
    postalCode: "",
    serviceAreas: "",
    businessHours: "",
    yearsInBusiness: "",
    keywords: "",
    description: "",
    priceRange: "",
    contactPhone: "",
    contactEmail: initialUser?.email ?? "",
    website: "",
    imageUrl: "",
    warrantyBadge: "",
    packagesText: "",
    galleryUrls: [] as string[],
  });
  const [crmDrafts, setCrmDrafts] = useState<
    Record<string, { tags: string; notes: string }>
  >({});
  const [crmSavingId, setCrmSavingId] = useState<string | null>(null);

  async function resizeListingImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const w = 640;
          const h = 360;
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Canvas unavailable"));
          const scale = Math.max(w / img.width, h / img.height);
          const sw = img.width * scale;
          const sh = img.height * scale;
          ctx.drawImage(img, (w - sw) / 2, (h - sh) / 2, sw, sh);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = reject;
        img.src = String(reader.result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function uploadToCloudinary(dataUrl: string): Promise<string | null> {
    const upRes = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataUrl, folder: "lead-orbit/services" }),
    });
    const upJson = await upRes.json();
    if (!upRes.ok || !upJson?.url) {
      setError(upJson?.error ?? "Cloudinary image upload failed.");
      return null;
    }
    return upJson.url as string;
  }

  async function handleNewListingImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setFeedback("Uploading service image to Cloudinary...");
    const dataUrl = await resizeListingImage(file);
    const uploadedUrl = await uploadToCloudinary(dataUrl);
    if (uploadedUrl) {
      setListingForm((prev) => ({ ...prev, imageUrl: uploadedUrl }));
      setFeedback("Service cover image uploaded to Cloudinary!");
    } else {
      setFeedback(null);
    }
  }

  async function handleExistingListingImage(
    listingId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setFeedback("Uploading service image to Cloudinary...");
    const dataUrl = await resizeListingImage(file);
    const uploadedUrl = await uploadToCloudinary(dataUrl);
    if (!uploadedUrl) {
      setFeedback(null);
      return;
    }
    const res = await fetch("/api/listings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: listingId, imageUrl: uploadedUrl }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Failed to update service image.");
      setFeedback(null);
      return;
    }
    setFeedback("Service cover image uploaded to Cloudinary and saved!");
    void loadDashboard();
  }

  const [eventForm, setEventForm] = useState({
    title: "",
    mode: "OFFLINE",
    market: initialUser?.market ?? "IN",
    city: initialUser?.city ?? "Mumbai",
    venueOrLink: "",
    category: "Tech Summit",
    keywords: "",
    description: "",
    startAt: "",
    capacity: "100",
    ticketPrice: "0",
  });

  const [resaleForm, setResaleForm] = useState({
    title: "",
    makerName: "",
    offerType: "SOFTWARE",
    audience: "B2B",
    market: initialUser?.market ?? "IN",
    city: initialUser?.city ?? "",
    keywords: "",
    description: "",
    priceLabel: "",
    commissionOrMargin: "",
  });

  const [referralForm, setReferralForm] = useState({
    title: "",
    requirement: "",
    segment: "IT & Software",
    market: initialUser?.market ?? "IN",
    city: initialUser?.city ?? "",
    keywords: "",
    rewardType: "COMMISSION",
    rewardValue: "",
    recipientName: "",
    recipientEmail: "",
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard");
      if (res.status === 401) {
        setUser(null);
        setData(null);
        return;
      }
      if (!res.ok) throw new Error("Failed to load dashboard");
      const json = (await res.json()) as DashboardData;
      setData(json);
    } catch {
      setError("Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (userId) {
      void loadDashboard();
    } else {
      setLoading(false);
    }
  }, [userId, loadDashboard]);

  async function saveCrmDetails(id: string, currentTags: string, currentNotes: string) {
    setCrmSavingId(id);
    setError(null);
    try {
      const res = await fetch("/api/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          providerTags: currentTags,
          notes: currentNotes,
        }),
      });
      if (res.ok) {
        setFeedback("Lead CRM tags & private notes saved.");
        void loadDashboard();
      } else {
        setError("Failed to save CRM notes.");
      }
    } finally {
      setCrmSavingId(null);
    }
  }

  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 5 - listingForm.galleryUrls.length);
    if (files.length === 0) return;
    setFeedback("Uploading portfolio gallery photos...");
    for (const file of files) {
      try {
        const dataUrl = await resizeListingImage(file);
        const upRes = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataUrl, folder: "lead-orbit/services" }),
        });
        const upJson = await upRes.json();
        if (upRes.ok && upJson?.url) {
          setListingForm((prev) => ({
            ...prev,
            galleryUrls: [...prev.galleryUrls, upJson.url].slice(0, 5),
          }));
        }
      } catch {
        // skip failed file
      }
    }
    setFeedback("Portfolio photos added to your draft listing.");
  }

  async function updateEnquiryStatus(id: string, status: string) {
    setError(null);
    const res = await fetch("/api/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setFeedback(`Enquiry updated to ${status.replace("_", " ")}.`);
      void loadDashboard();
    } else {
      setError("Failed to update enquiry status.");
    }
  }

  async function actOnReferral(
    referralId: string,
    action: "ACCEPT" | "MARK_WORKED_OUT" | "MARK_REWARDED"
  ) {
    setError(null);
    const res = await fetch(`/api/referrals/${referralId}/hop`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      setFeedback(`Referral marked ${action.replaceAll("_", " ").toLowerCase()}.`);
      void loadDashboard();
    } else {
      setError("Failed to update referral.");
    }
  }

  async function submitListing(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const parsedPackages = listingForm.packagesText
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const [name, ...rest] = entry.split(":");
        return {
          name: (name ?? "").trim(),
          price: rest.join(":").trim() || "Custom",
        };
      })
      .filter((p) => p.name);
    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...listingForm,
        packagesJson: parsedPackages.length > 0 ? JSON.stringify(parsedPackages) : null,
        galleryUrlsJson:
          listingForm.galleryUrls.length > 0
            ? JSON.stringify(listingForm.galleryUrls)
            : null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Failed to create listing.");
      return;
    }
    setFeedback("Service listing published and now searchable.");
    setListingForm((f) => ({
      ...f,
      title: "",
      state: "",
      address: "",
      postalCode: "",
      serviceAreas: "",
      businessHours: "",
      yearsInBusiness: "",
      keywords: "",
      description: "",
      priceRange: "",
      contactPhone: "",
      website: "",
      warrantyBadge: "",
      packagesText: "",
      galleryUrls: [],
    }));
    void loadDashboard();
  }

  async function submitEvent(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...eventForm,
        capacity: Number(eventForm.capacity),
        ticketPrice: Number(eventForm.ticketPrice),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Failed to create event.");
      return;
    }
    setFeedback("Event published and open for registration.");
    setEventForm((f) => ({
      ...f,
      title: "",
      venueOrLink: "",
      keywords: "",
      description: "",
      startAt: "",
    }));
    void loadDashboard();
  }

  async function submitResale(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/resales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(resaleForm),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Failed to create resale offer.");
      return;
    }
    setFeedback("Resale offer published.");
    setResaleForm((f) => ({
      ...f,
      title: "",
      makerName: "",
      keywords: "",
      description: "",
      priceLabel: "",
      commissionOrMargin: "",
    }));
    void loadDashboard();
  }

  async function submitReferral(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/referrals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(referralForm),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Failed to post referral.");
      return;
    }
    setFeedback("Referral requirement posted and tracked.");
    setReferralForm((f) => ({
      ...f,
      title: "",
      requirement: "",
      keywords: "",
      rewardValue: "",
      recipientName: "",
      recipientEmail: "",
    }));
    void loadDashboard();
  }

  const isSeeker = user?.role === "SEEKER";
  const [copiedShareKey, setCopiedShareKey] = useState<string | null>(null);

  async function copyShareUrl(key: string, path: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopiedShareKey(key);
      setTimeout(() => setCopiedShareKey(null), 2000);
    } catch {
      setCopiedShareKey(null);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--jdh-bg-page)]">
      <header className="font-jd border-b border-[var(--uc-color-7)] bg-[var(--uc-color-8)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/explore"
              className="flex items-center gap-1.5 rounded-[5px] border border-[var(--uc-color-6)] px-3 py-1.5 text-[13px] font-semibold text-[var(--jd-color-414e5a)] hover:bg-[var(--jd-bg-hover)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to explore</span>
            </Link>
            <h1 className="text-[18px] font-bold text-[var(--jd-text-timer-countdown)]">
              {isSeeker ? "My Seeker Profile & Bookings" : "Service Provider Business Dashboard"}
            </h1>
            {user && (
              <span
                className={`rounded-[200px] px-2.5 py-0.5 text-[11px] font-bold text-[var(--uc-color-8)] ${
                  isSeeker ? "bg-[var(--jd-bg-dc-primary)]" : "bg-[var(--uc-color-3)]"
                }`}
              >
                {isSeeker ? "Service Seeker" : "Service Provider"}
              </span>
            )}
          </div>

          {user ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {!isSeeker && (
                <>
                  <Link
                    href={`/provider/${user.slug || user.id}`}
                    className="rounded-[5px] border border-[var(--uc-color-5)] bg-[var(--jd-bg-blog-card-3)] px-3 py-1.5 text-[12px] font-semibold text-[var(--uc-color-3)] hover:opacity-90"
                  >
                    Business Profile →
                  </Link>
                  <button
                    type="button"
                    onClick={() => void copyShareUrl("header-profile", `/provider/${user.slug || user.id}`)}
                    className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-1.5 text-[12px] font-semibold text-[var(--jd-color-414e5a)] hover:bg-[var(--jd-bg-hover)]"
                  >
                    {copiedShareKey === "header-profile" ? (
                      <Check className="h-3.5 w-3.5 text-[var(--jdh-accent-green)]" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedShareKey === "header-profile" ? "Copied!" : "Share Business"}
                    </span>
                  </button>
                </>
              )}
              <span className="text-[13px] font-semibold text-[var(--jd-color-414e5a)]">
                {user.companyName && !isSeeker ? `${user.companyName} · ` : ""}
                {user.name} · {user.city} ({user.market})
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="rounded-[5px] bg-[var(--jd-bg-dc-primary)] px-4 py-1.5 text-[14px] font-semibold text-[var(--uc-color-8)] hover:bg-[var(--jd-bg-dc-primary-hover)]"
            >
              Sign in
            </button>
          )}
        </div>
      </header>

      <main className="font-uc mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!user ? (
          <div className="mx-auto max-w-lg rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] p-8 text-center">
            <h2 className="text-[20px] font-bold text-[var(--uc-color-1)]">
              Sign in to access your profile & activity
            </h2>
            <p className="mt-2 text-[14px] text-[var(--uc-color-4)]">
              Browsing and searching are open to everyone. Sign in or create a Service
              Seeker or Service Provider account to manage your activity.
            </p>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="mt-5 rounded-[8px] bg-[var(--uc-color-3)] px-6 py-2.5 text-[14px] font-semibold text-[var(--uc-color-8)]"
            >
              Sign in or create account
            </button>
          </div>
        ) : isSeeker ? (
          loading ? (
            <div className="mt-6 h-48 animate-pulse rounded-[8px] bg-[var(--jd-bg-shimmer-highlight)]" />
          ) : !data ? (
            <div className="mt-6 rounded-[10px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-6 text-center">
              <p className="text-[14px] font-semibold text-[var(--color-error)]">
                {error ?? "Could not load dashboard data."}
              </p>
              <button
                type="button"
                onClick={() => void loadDashboard()}
                className="mt-3 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2 text-[13px] font-semibold text-[var(--uc-color-8)]"
              >
                Retry
              </button>
            </div>
          ) : (
            <SeekerProfileHub
              user={user}
              data={data}
              onUserUpdated={(updated) => setUser(updated)}
              onRefresh={() => void loadDashboard()}
              reviewState={{
                reviewingListingId,
                setReviewingListingId,
                reviewRating,
                setReviewRating,
                reviewComment,
                setReviewComment,
                reviewSaving,
                submitReview,
              }}
            />
          )
        ) : (
          <>
            {(() => {
              const strength = computeUserProfileStrength(user);
              if (strength.score >= 100) return null;
              return (
                <div className="mb-5 rounded-[12px] border border-[var(--uc-color-5)] bg-gradient-to-r from-[#F7F4FF] via-white to-[#EEF4FF] p-4 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold text-[var(--uc-color-1)]">
                          Day-0 Profile Strength: {strength.score}%
                        </span>
                        <span className="rounded-[200px] bg-[var(--uc-color-3)] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          {strength.level}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[var(--uc-color-4)]">
                        {strength.missingTips.slice(0, 3).join(" · ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab("PROFILE")}
                      className="rounded-[6px] bg-[var(--uc-color-3)] px-3.5 py-1.5 text-[12px] font-bold text-white hover:opacity-95"
                    >
                      Complete Profile →
                    </button>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--uc-color-7)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[var(--uc-color-3)] to-[var(--jdh-accent-green)] transition-all"
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>
                </div>
              );
            })()}
            {/* Module-themed Segmented Tab Bar */}
            <div className="font-jdh inline-flex flex-wrap gap-1.5 rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]" role="tablist">
              {(
                [
                  {
                    id: "LEAD_GEN",
                    label: "Lead generation",
                    icon: Briefcase,
                    count: data ? data.incomingEnquiries.length + data.myListings.length : null,
                    activeClass: "bg-[var(--uc-color-3)] text-[var(--uc-color-8)] shadow-sm",
                  },
                  {
                    id: "NETWORKING",
                    label: "Networking events",
                    icon: Calendar,
                    count: data ? data.organizedEvents.length + data.myRegistrations.length : null,
                    activeClass: "font-bms bg-[var(--bms-accent)] text-[var(--bms-white)] shadow-sm",
                  },
                  {
                    id: "RESELLING",
                    label: "Reselling",
                    icon: Package,
                    count: data ? data.myResaleOffers.length + data.myResaleEnquiries.length : null,
                    activeClass: "bg-[var(--jdh-accent-orange)] text-[var(--jdh-bg-card)] shadow-sm",
                  },
                  {
                    id: "REFER",
                    label: "Referrals",
                    icon: GitBranch,
                    count: data ? data.createdReferrals.length + data.assignedReferrals.length : null,
                    activeClass: "bg-[var(--jdh-accent-green)] text-[var(--jdh-bg-card)] shadow-sm",
                  },
                  {
                    id: "PROFILE",
                    label: "Profile & Verification",
                    icon: CheckCircle2,
                    count: null,
                    activeClass: "bg-[var(--jd-text-timer-countdown)] text-[var(--uc-color-8)] shadow-sm",
                  },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => {
                      setTab(t.id);
                      setFeedback(null);
                      setError(null);
                    }}
                    className={`flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[12px] font-semibold transition-all sm:gap-2 sm:px-4 sm:py-2 sm:text-[14px] ${
                      active
                        ? t.activeClass
                        : "text-[var(--jdh-text-body)] hover:bg-[var(--jdh-surface-muted)] hover:text-[var(--jdh-text-primary)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{t.label}</span>
                    {t.count !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[var(--jdh-surface-muted)] text-[var(--jdh-text-secondary)]"
                        }`}
                      >
                        {t.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {feedback && (
              <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-surface-blue)] px-4 py-3 text-[14px] font-semibold text-[var(--jdh-accent-green)]">
                <CheckCircle2 className="h-4 w-4" />
                <span>{feedback}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-[10px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-4 py-3 text-[14px] text-[var(--color-error)]"
              >
                {error}
              </div>
            )}

            {loading ? (
              <div className="mt-6 h-48 animate-pulse rounded-[10px] bg-[var(--jdh-surface-muted)]" />
            ) : !data ? (
              <div className="mt-6 rounded-[10px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-6 text-center">
                <p className="text-[14px] font-semibold text-[var(--color-error)]">
                  {error ?? "Could not load dashboard data."}
                </p>
                <button
                  type="button"
                  onClick={() => void loadDashboard()}
                  className="mt-3 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2 text-[13px] font-semibold text-[var(--uc-color-8)]"
                >
                  Retry
                </button>
              </div>
            ) : tab === "PROFILE" ? (
              <div className="mt-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--uc-color-5)] bg-[#F7F4FF] px-5 py-3.5">
                  <div>
                    <p className="text-[14px] font-bold text-[var(--uc-color-1)]">
                      Featured Portfolio, Visitor Insights &amp; Endorsements
                    </p>
                    <p className="text-[12px] text-[var(--uc-color-4)]">
                      Pin case studies, view who visited your business page, and manage partner endorsements in your Profile House.
                    </p>
                  </div>
                  <Link
                    href="/profile?section=FEATURED"
                    className="rounded-[6px] bg-[var(--uc-color-3)] px-3.5 py-2 text-[12px] font-bold text-white hover:opacity-95"
                  >
                    Manage Featured Showcase →
                  </Link>
                </div>
                <AccountProfileCard
                  user={user}
                  onUpdated={(updated) => setUser(updated)}
                />
              </div>
            ) : (
              <>
                {/* Module-specific KPI Summary Strip */}
                <div className="font-jdh mt-6 grid gap-4 sm:grid-cols-3">
                  {tab === "LEAD_GEN" && (
                    <>
                      <div className="flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--uc-color-3)] bg-[var(--jdh-bg-card)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div>
                          <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">Published Listings</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-text-primary)]">{data.myListings.length}</p>
                          <p className="mt-1 text-[11px] text-[var(--jdh-text-muted)]">Live in search & sectors</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]">
                          <Briefcase className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--jdh-accent-blue)] bg-[var(--jdh-bg-card)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div>
                          <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">Incoming Bookings & Leads</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-text-primary)]">{data.incomingEnquiries.length}</p>
                          <p className="mt-1 text-[11px] text-[var(--jdh-text-muted)]">Appointments, calls & enquiries</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--jdh-surface-blue)] text-[var(--jdh-accent-blue)]">
                          <Inbox className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--jdh-accent-green)] bg-[var(--jdh-bg-card)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div>
                          <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">Closed Won</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-accent-green)]">
                            {data.incomingEnquiries.filter((e) => e.status === "CLOSED_WON").length}
                          </p>
                          <p className="mt-1 text-[11px] text-[var(--jdh-text-muted)]">Converted opportunities</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--jdh-surface-muted)] text-[var(--jdh-accent-green)]">
                          <CheckCircle2 className="h-5 w-5" />
                        </span>
                      </div>
                    </>
                  )}
                  {tab === "NETWORKING" && (
                    <>
                      <div className="font-bms flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--bms-accent)] bg-[var(--bms-white)] p-5 shadow-[0_1px_4px_rgba(0,0,0,0.05)]">
                        <div>
                          <p className="text-[12px] font-medium text-[var(--bms-text-body)]">Events Organized</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--bms-text-primary)]">{data.organizedEvents.length}</p>
                          <p className="mt-1 text-[11px] text-[var(--bms-text-secondary)]">Online, offline & hybrid</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#FFF1F3] text-[var(--bms-accent)]">
                          <Calendar className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="font-bms flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--bms-text-primary)] bg-[var(--bms-white)] p-5 shadow-[0_1px_4px_rgba(0,0,0,0.05)]">
                        <div>
                          <p className="text-[12px] font-medium text-[var(--bms-text-body)]">Total Attendees Registered</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--bms-accent)]">
                            {data.organizedEvents.reduce((sum, ev) => sum + ev._count.registrations, 0)}
                          </p>
                          <p className="mt-1 text-[11px] text-[var(--bms-text-secondary)]">Across your events</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--bms-bg)] text-[var(--bms-text-primary)]">
                          <Users className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="font-bms flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--jdh-accent-green)] bg-[var(--bms-white)] p-5 shadow-[0_1px_4px_rgba(0,0,0,0.05)]">
                        <div>
                          <p className="text-[12px] font-medium text-[var(--bms-text-body)]">My Event Tickets</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-accent-green)]">{data.myRegistrations.length}</p>
                          <p className="mt-1 text-[11px] text-[var(--bms-text-secondary)]">Confirmed passes</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#EEFBF0] text-[var(--jdh-accent-green)]">
                          <Ticket className="h-5 w-5" />
                        </span>
                      </div>
                    </>
                  )}
                  {tab === "RESELLING" && (
                    <>
                      <div className="flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--jdh-accent-burnt)] bg-[var(--jdh-bg-card)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div>
                          <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">Active Resale Offers</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-accent-burnt)]">{data.myResaleOffers.length}</p>
                          <p className="mt-1 text-[11px] text-[var(--jdh-text-muted)]">Software & service bundles</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--jdh-surface-muted)] text-[var(--jdh-accent-burnt)]">
                          <Package className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--jdh-accent-orange)] bg-[var(--jdh-bg-card)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div>
                          <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">Buyer Requests</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-text-primary)]">
                            {data.myResaleOffers.reduce((sum, r) => sum + r.enquiries.length, 0)}
                          </p>
                          <p className="mt-1 text-[11px] text-[var(--jdh-text-muted)]">Partner enquiries received</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--jdh-surface-muted)] text-[var(--jdh-accent-orange)]">
                          <Inbox className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--jdh-accent-blue)] bg-[var(--jdh-bg-card)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div>
                          <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">My Outgoing Requests</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-accent-blue)]">{data.myResaleEnquiries.length}</p>
                          <p className="mt-1 text-[11px] text-[var(--jdh-text-muted)]">Offers you requested</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--jdh-surface-blue)] text-[var(--jdh-accent-blue)]">
                          <Users className="h-5 w-5" />
                        </span>
                      </div>
                    </>
                  )}
                  {tab === "REFER" && (
                    <>
                      <div className="flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--jd-bg-avatar-accent)] bg-[var(--jdh-bg-card)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div>
                          <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">Assigned to Me</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-text-primary)]">{data.assignedReferrals.length}</p>
                          <p className="mt-1 text-[11px] text-[var(--jdh-text-muted)]">Incoming referral opportunities</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--jd-bg-avatar-odd)] text-[var(--jd-text-discount-off)]">
                          <GitBranch className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--jdh-accent-blue)] bg-[var(--jdh-bg-card)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div>
                          <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">Created by Me</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-text-primary)]">{data.createdReferrals.length}</p>
                          <p className="mt-1 text-[11px] text-[var(--jdh-text-muted)]">Requirements passed onward</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--jdh-surface-blue)] text-[var(--jdh-accent-blue)]">
                          <Sparkles className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="flex items-start justify-between rounded-[10px] border border-[var(--jdh-border-light)] border-l-4 border-l-[var(--jdh-accent-green)] bg-[var(--jdh-bg-card)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div>
                          <p className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">Worked Out / Rewarded</p>
                          <p className="mt-1 text-[28px] font-bold leading-[32px] text-[var(--jdh-accent-green)]">
                            {[...data.assignedReferrals, ...data.createdReferrals].filter(
                              (r) => r.status === "WORKED_OUT" || r.status === "REWARDED"
                            ).length}
                          </p>
                          <p className="mt-1 text-[11px] text-[var(--jdh-text-muted)]">Completed referral deals</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--jdh-surface-muted)] text-[var(--jdh-accent-green)]">
                          <CheckCircle2 className="h-5 w-5" />
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-12">
                  {/* Left 7 cols: Activity & Tracking */}
                  <div className="space-y-6 lg:col-span-7">
                  {tab === "LEAD_GEN" && (
                    <>
                      <section className="overflow-hidden rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center justify-between border-b border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-page)]/70 px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <Inbox className="h-4 w-4 text-[var(--uc-color-3)]" />
                            <h2 className="text-[16px] font-bold text-[var(--jdh-text-primary)]">
                              Incoming enquiries
                            </h2>
                          </div>
                          <span className="rounded-full bg-[var(--jd-bg-blog-card-3)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--uc-color-3)]">
                            {data.incomingEnquiries.length}
                          </span>
                        </div>
                        <div className="p-5">
                        {data.incomingEnquiries.length === 0 ? (
                          <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-[var(--jdh-border-mid)] bg-[var(--jdh-bg-page)]/60 py-8 text-center">
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]">
                              <Inbox className="h-5 w-5" />
                            </span>
                            <p className="mt-3 text-[14px] font-semibold text-[var(--jdh-text-primary)]">
                              No enquiries received yet
                            </p>
                            <p className="mt-1 max-w-xs text-[12px] text-[var(--jdh-text-secondary)]">
                              Publish a service listing on the right to start receiving appointments, call requests, and project leads.
                            </p>
                          </div>
                        ) : (
                          <div className="mt-4 space-y-3">
                            {data.incomingEnquiries.map((enq) => (
                              <div
                                key={enq.id}
                                className="rounded-[8px] border border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)] p-4"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[14px] font-bold text-[var(--uc-color-1)]">
                                    {enq.senderName} ({enq.senderEmail})
                                  </span>
                                  <select
                                    aria-label={`Status for enquiry from ${enq.senderName}`}
                                    value={enq.status}
                                    onChange={(e) =>
                                      void updateEnquiryStatus(enq.id, e.target.value)
                                    }
                                    className="rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2 py-1 text-[12px] font-semibold"
                                  >
                                    <option value="NEW">NEW</option>
                                    <option value="CONTACTED">CONTACTED</option>
                                    <option value="QUALIFIED">QUALIFIED</option>
                                    <option value="CLOSED_WON">CLOSED WON</option>
                                    <option value="CLOSED_LOST">CLOSED LOST</option>
                                  </select>
                                </div>
                                <p className="mt-1 text-[12px] font-medium text-[var(--uc-color-4)]">
                                  {enq.enquiryType ? `${enq.enquiryType.replace("_", " ")} · ` : ""}
                                  For: {enq.listing.title}
                                  {enq.preferredDate ? ` · Preferred: ${enq.preferredDate}` : ""}
                                  {enq.budget ? ` · Budget: ${enq.budget}` : ""}
                                </p>
                                <p className="mt-2 text-[14px] text-[var(--uc-color-2)]">
                                  {enq.requirement}
                                </p>
                                {/* Private Provider CRM Notes & Tags */}
                                {(() => {
                                  const draft = crmDrafts[enq.id] ?? {
                                    tags: enq.providerTags ?? "",
                                    notes: enq.notes ?? "",
                                  };
                                  return (
                                    <div className="mt-3 rounded-[6px] border border-[var(--uc-color-6)] bg-white p-2.5 space-y-2">
                                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[var(--uc-color-3)]">
                                        <span>Private Lead CRM (Only visible to you)</span>
                                        {typeof enq.firstResponseMinutes === "number" && (
                                          <span className="rounded-[4px] bg-[#EEFBF0] px-2 py-0.5 text-[10px] text-[var(--jdh-accent-green)]">
                                            First reply: {enq.firstResponseMinutes} min
                                          </span>
                                        )}
                                      </div>
                                      <div className="grid gap-2 sm:grid-cols-12">
                                        <input
                                          type="text"
                                          placeholder="Tags (e.g. VIP, Urgent)"
                                          value={draft.tags}
                                          onChange={(e) =>
                                            setCrmDrafts((prev) => ({
                                              ...prev,
                                              [enq.id]: { ...draft, tags: e.target.value },
                                            }))
                                          }
                                          className="rounded-[4px] border border-[var(--uc-color-6)] px-2.5 py-1 text-[12px] sm:col-span-4"
                                        />
                                        <input
                                          type="text"
                                          placeholder="Private follow-up note..."
                                          value={draft.notes}
                                          onChange={(e) =>
                                            setCrmDrafts((prev) => ({
                                              ...prev,
                                              [enq.id]: { ...draft, notes: e.target.value },
                                            }))
                                          }
                                          className="rounded-[4px] border border-[var(--uc-color-6)] px-2.5 py-1 text-[12px] sm:col-span-6"
                                        />
                                        <button
                                          type="button"
                                          disabled={crmSavingId === enq.id}
                                          onClick={() =>
                                            void saveCrmDetails(enq.id, draft.tags, draft.notes)
                                          }
                                          className="rounded-[4px] bg-[var(--uc-color-1)] px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-50 sm:col-span-2"
                                        >
                                          {crmSavingId === enq.id ? "Saving..." : "Save CRM"}
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })()}
                                <ServiceProgressTracker
                                  enquiryId={enq.id}
                                  status={enq.status}
                                  updates={enq.updates}
                                  viewerRole="PROVIDER"
                                  onUpdated={() => void loadDashboard()}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                        </div>
                      </section>

                      <section className="overflow-hidden rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center justify-between border-b border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-page)]/70 px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4 text-[var(--uc-color-3)]" />
                            <h2 className="text-[16px] font-bold text-[var(--jdh-text-primary)]">
                              My listings & sent enquiries
                            </h2>
                          </div>
                          <span className="rounded-full bg-[var(--jd-bg-blog-card-3)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--uc-color-3)]">
                            {data.myListings.length + data.outgoingEnquiries.length}
                          </span>
                        </div>
                        <div className="p-5">
                        <div className="mt-3 space-y-2">
                          {data.myListings.map((l) => (
                            <div
                              key={l.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--uc-color-7)] p-2.5 text-[14px]"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="h-12 w-16 shrink-0 overflow-hidden rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)]">
                                  {l.imageUrl ? (
                                    <img
                                      src={l.imageUrl}
                                      alt={l.title}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-[10px] font-semibold text-[var(--uc-color-4)]">
                                      Default
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="block truncate font-semibold text-[var(--uc-color-1)]">
                                      {l.title}
                                    </span>
                                    {l.isFeatured && (
                                      <span className="rounded-[200px] bg-[var(--jdh-accent-orange)] px-2 py-0.5 text-[10px] font-bold text-white">
                                        Featured
                                      </span>
                                    )}
                                  </div>
                                  <span className="block truncate text-[12px] text-[var(--uc-color-4)]">
                                    {l.city} ({l.market}) · {l.segment} ·{" "}
                                    <strong className="text-[var(--jdh-accent-blue-dark)]">
                                      {l.viewCount ?? 0} views
                                    </strong>
                                    {typeof l.avgResponseMinutes === "number" && (
                                      <span className="ml-1.5 rounded-[4px] bg-[#EEFBF0] px-1.5 py-0.5 text-[10px] font-bold text-[var(--jdh-accent-green)]">
                                        Avg reply: {l.avgResponseMinutes}m
                                      </span>
                                    )}
                                  </span>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  href={`/business/${l.slug || l.id}`}
                                  className="rounded-[4px] border border-[var(--jdh-border-light)] bg-[var(--jdh-surface-blue)]/50 px-2.5 py-1 text-[11px] font-semibold text-[var(--jdh-accent-blue-dark)] hover:bg-[var(--jdh-surface-blue)]"
                                >
                                  Public page →
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => void copyShareUrl(`svc-${l.id}`, `/business/${l.slug || l.id}`)}
                                  className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--jdh-border-light)] bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--jdh-text-primary)] hover:bg-[var(--jdh-surface-muted)]"
                                >
                                  {copiedShareKey === `svc-${l.id}` ? (
                                    <Check className="h-3 w-3 text-[var(--jdh-accent-green)]" />
                                  ) : (
                                    <Share2 className="h-3 w-3" />
                                  )}
                                  <span>{copiedShareKey === `svc-${l.id}` ? "Copied" : "Share"}</span>
                                </button>
                                <label className="cursor-pointer rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2.5 py-1 text-[11px] font-semibold text-[var(--uc-color-1)] hover:border-[var(--uc-color-3)]">
                                  {l.imageUrl ? "Change photo" : "Upload photo"}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => handleExistingListingImage(l.id, e)}
                                  />
                                </label>
                                <span className="text-[12px] font-semibold text-[var(--uc-color-3)]">
                                  {l._count.enquiries} enquiries
                                </span>
                              </div>
                            </div>
                          ))}
                          {data.outgoingEnquiries.map((oe) => (
                            <div
                              key={oe.id}
                              className="rounded-[6px] border border-[var(--uc-color-7)] bg-[var(--uc-color-8)] p-3 text-[13px]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-[var(--uc-color-1)]">
                                  Sent to {oe.listing.companyName} ({oe.listing.title})
                                </span>
                                <span className="rounded-[4px] bg-[var(--jd-bg-light-blues)] px-2 py-0.5 text-[11px] font-semibold text-[var(--jd-text-timer-countdown)]">
                                  {oe.status}
                                </span>
                              </div>
                              <p className="mt-1 text-[var(--uc-color-2)]">
                                {oe.requirement}
                              </p>
                              <ServiceProgressTracker
                                enquiryId={oe.id}
                                status={oe.status}
                                updates={oe.updates}
                                viewerRole="SEEKER"
                                onUpdated={() => void loadDashboard()}
                              />
                            </div>
                          ))}
                        </div>
                        </div>
                      </section>
                    </>
                  )}

                  {tab === "NETWORKING" && (
                    <>
                      <section className="font-bms overflow-hidden rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] shadow-[0_2px_8px_rgba(0,0,0,0.05)]">
                        <div className="flex items-center justify-between border-b border-[var(--jdh-border-subtle)] bg-[var(--bms-bg)] px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <Ticket className="h-4 w-4 text-[var(--bms-accent)]" />
                            <h2 className="text-[16px] font-bold text-[var(--bms-text-primary)]">
                              My event tickets
                            </h2>
                          </div>
                          <span className="rounded-[20px] bg-[#FFF1F3] px-2.5 py-0.5 text-[12px] font-bold text-[var(--bms-accent)]">
                            {data.myRegistrations.length}
                          </span>
                        </div>
                        <div className="p-5">
                          {data.myRegistrations.length === 0 ? (
                            <div className="flex flex-col items-center rounded-[8px] border border-dashed border-[var(--jdh-border-mid)] bg-[var(--bms-bg)]/70 px-5 py-7 text-center">
                              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF1F3] text-[var(--bms-accent)]">
                                <Ticket className="h-5 w-5" />
                              </span>
                              <p className="mt-3 text-[15px] font-bold text-[var(--bms-text-primary)]">
                                No event passes yet
                              </p>
                              <p className="mt-1 max-w-sm text-[13px] text-[var(--bms-text-body)]">
                                Register for summits, industry meetups, or online briefings to get instant BookMyShow-style ticket codes here.
                              </p>
                              <Link
                                href="/events"
                                className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--bms-accent)] px-4 py-2 text-[13px] font-bold text-[var(--bms-white)] transition-opacity hover:opacity-95"
                              >
                                <span>Browse live events</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {data.myRegistrations.map((reg) => (
                                <div
                                  key={reg.id}
                                  className="overflow-hidden rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] shadow-xs"
                                >
                                  <div className="flex items-center justify-between bg-[var(--bms-text-primary)] px-4 py-2 text-[var(--bms-white)]">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                                      {reg.event.mode} Pass
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-[20px] bg-[var(--bms-accent)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--bms-white)]">
                                      <Ticket className="h-3 w-3" />
                                      {reg.ticketCode}
                                    </span>
                                  </div>
                                  <div className="border-t border-dashed border-[var(--jdh-border-mid)] p-4">
                                    <p className="text-[15px] font-bold text-[var(--bms-text-primary)]">
                                      {reg.event.title}
                                    </p>
                                    <p className="mt-1 text-[13px] text-[var(--bms-text-body)]">
                                      {reg.event.city} · {reg.event.venueOrLink}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </section>

                      <section className="font-bms overflow-hidden rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] shadow-[0_2px_8px_rgba(0,0,0,0.05)]">
                        <div className="flex items-center justify-between border-b border-[var(--jdh-border-subtle)] bg-[var(--bms-bg)] px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-[var(--bms-accent)]" />
                            <h2 className="text-[16px] font-bold text-[var(--bms-text-primary)]">
                              Events I organize
                            </h2>
                          </div>
                          <span className="rounded-[20px] bg-[#FFF1F3] px-2.5 py-0.5 text-[12px] font-bold text-[var(--bms-accent)]">
                            {data.organizedEvents.length}
                          </span>
                        </div>
                        <div className="p-5">
                          {data.organizedEvents.length === 0 ? (
                            <p className="text-[14px] text-[var(--bms-text-body)]">
                              No events published yet. Use the form on the right to launch your first event.
                            </p>
                          ) : (
                            <div className="space-y-3">
                              {data.organizedEvents.map((ev) => {
                                const fillPct = ev.capacity > 0
                                  ? Math.min(100, Math.round((ev._count.registrations / ev.capacity) * 100))
                                  : 0;
                                return (
                                  <div
                                    key={ev.id}
                                    className="rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] p-4 transition-shadow hover:shadow-sm"
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="rounded-[20px] bg-[#FFF1F3] px-2.5 py-0.5 text-[11px] font-bold text-[var(--bms-accent)]">
                                            {ev.mode}
                                          </span>
                                          <span className="text-[12px] font-medium text-[var(--bms-text-body)]">
                                            {ev.city} ({ev.market})
                                          </span>
                                          <span className="text-[12px] text-[var(--bms-text-secondary)]">
                                            · {new Date(ev.startAt).toLocaleDateString()}
                                          </span>
                                        </div>
                                        <h3 className="mt-1.5 text-[15px] font-bold text-[var(--bms-text-primary)]">
                                          {ev.title}
                                        </h3>
                                      </div>
                                      <span className="rounded-[6px] bg-[var(--bms-bg)] px-2.5 py-1 text-[12px] font-bold text-[var(--bms-text-primary)]">
                                        {ev.ticketPrice > 0 ? `${ev.currency} ${ev.ticketPrice}` : "Free Entry"}
                                      </span>
                                    </div>
                                    <div className="mt-3">
                                      <div className="flex items-center justify-between text-[12px]">
                                        <span className="font-medium text-[var(--bms-text-body)]">
                                          Seat occupancy
                                        </span>
                                        <span className="font-bold text-[var(--bms-accent)]">
                                          {ev._count.registrations} / {ev.capacity} seats ({fillPct}%)
                                        </span>
                                      </div>
                                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bms-bg)]">
                                        <div
                                          className="h-full rounded-full bg-[var(--bms-accent)] transition-all"
                                          style={{ width: `${fillPct}%` }}
                                        />
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </section>
                    </>
                  )}

                  {tab === "RESELLING" && (
                    <section className="font-jdh overflow-hidden rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] shadow-[0_1px_4px_rgba(0,0,0,0.05)]">
                      <div className="flex items-center justify-between border-b border-[var(--jdh-border-subtle)] bg-[#FFF4EF] px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-[var(--jdh-accent-orange)]" />
                          <h2 className="text-[16px] font-bold text-[var(--jdh-text-primary)]">
                            My resale offers &amp; buyer requests
                          </h2>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-bold text-[var(--jdh-accent-burnt)] shadow-2xs">
                          {data.myResaleOffers.length + data.myResaleEnquiries.length}
                        </span>
                      </div>
                      <div className="p-5 space-y-3">
                        {data.myResaleOffers.length === 0 && data.myResaleEnquiries.length === 0 ? (
                          <p className="text-[14px] text-[var(--jdh-text-body)]">
                            No resale offers or buyer requests yet. Publish an offer on the right to start.
                          </p>
                        ) : (
                          <>
                            {data.myResaleOffers.map((offer) => (
                              <div
                                key={offer.id}
                                className="rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-4 transition-shadow hover:shadow-xs"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-[15px] font-bold text-[var(--jdh-text-primary)]">
                                    {offer.title}
                                  </p>
                                  <span className="rounded-[4px] bg-[#FFF4EF] px-2.5 py-0.5 text-[12px] font-bold text-[var(--jdh-accent-burnt)]">
                                    {offer.priceLabel}
                                  </span>
                                </div>
                                <p className="mt-1 text-[13px] text-[var(--jdh-text-body)]">
                                  Maker: <strong className="text-[var(--jdh-text-primary)]">{offer.makerName}</strong> · {offer.offerType} ·{" "}
                                  <span className="font-semibold text-[var(--jdh-accent-green)]">
                                    {offer.enquiries.length} buyer request(s)
                                  </span>
                                </p>
                              </div>
                            ))}
                            {data.myResaleEnquiries.map((re) => (
                              <div
                                key={re.id}
                                className="rounded-[8px] border border-[var(--jdh-border-light)] bg-[var(--jdh-surface-blue)]/50 p-3.5 text-[13px]"
                              >
                                <strong className="text-[var(--jdh-text-primary)]">Requested: {re.offer.title}</strong> ({re.offer.makerName}) — {re.message}
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    </section>
                  )}

                  {tab === "REFER" && (
                    <section className="font-jd overflow-hidden rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] shadow-[0_1px_4px_rgba(0,0,0,0.05)]">
                      <div className="flex items-center justify-between border-b border-[var(--jdh-border-subtle)] bg-[#EEFBF0] px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <GitBranch className="h-4 w-4 text-[var(--jdh-accent-green)]" />
                          <h2 className="text-[16px] font-bold text-[var(--jdh-text-primary)]">
                            Tracked referrals ({data.createdReferrals.length} created · {data.assignedReferrals.length} assigned)
                          </h2>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-bold text-[var(--jdh-accent-green)] shadow-2xs">
                          {data.createdReferrals.length + data.assignedReferrals.length}
                        </span>
                      </div>
                      <div className="p-5 space-y-4">
                        {[...data.assignedReferrals, ...data.createdReferrals].map(
                          (ref) => (
                            <div
                              key={ref.id}
                              className="rounded-[8px] border border-[var(--uc-color-7)] p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-[15px] font-bold text-[var(--uc-color-1)]">
                                  {ref.title}
                                </h3>
                                <span className="rounded-[4px] bg-[var(--jd-bg-avatar-odd)] px-2 py-0.5 text-[12px] font-semibold text-[var(--jd-text-discount-off)]">
                                  {ref.status} · {ref.rewardValue}
                                </span>
                              </div>
                              <p className="mt-1 text-[12px] text-[var(--uc-color-4)]">
                                {ref.segment} · {ref.city} ({ref.market})
                              </p>
                              {ref.hops.length > 0 && (
                                <div className="mt-3 space-y-1 border-l-2 border-[var(--uc-color-5)] pl-3 text-[12px] text-[var(--uc-color-2)]">
                                  {ref.hops.map((h, i) => (
                                    <p key={h.id}>
                                      Hop {i + 1}: Passed to <strong>{h.toName}</strong> (
                                      {h.toEmail}){h.note ? ` — "${h.note}"` : ""}
                                    </p>
                                  ))}
                                </div>
                              )}
                              <div className="mt-3 flex flex-wrap gap-2">
                                {ref.status !== "ACCEPTED" &&
                                  ref.status !== "WORKED_OUT" &&
                                  ref.status !== "REWARDED" && (
                                    <button
                                      type="button"
                                      onClick={() => void actOnReferral(ref.id, "ACCEPT")}
                                      className="rounded-[4px] border border-[var(--uc-color-6)] px-3 py-1 text-[12px] font-semibold text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-hover)]"
                                    >
                                      Accept requirement
                                    </button>
                                  )}
                                {ref.status !== "WORKED_OUT" &&
                                  ref.status !== "REWARDED" && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void actOnReferral(ref.id, "MARK_WORKED_OUT")
                                      }
                                      className="rounded-[4px] bg-[var(--jd-bg-green)] px-3 py-1 text-[12px] font-semibold text-[var(--uc-color-8)]"
                                    >
                                      Mark worked out
                                    </button>
                                  )}
                                {ref.status === "WORKED_OUT" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void actOnReferral(ref.id, "MARK_REWARDED")
                                    }
                                    className="rounded-[4px] bg-[var(--uc-color-3)] px-3 py-1 text-[12px] font-semibold text-[var(--uc-color-8)]"
                                  >
                                    Mark reward settled
                                  </button>
                                )}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </section>
                  )}
                </div>

                {/* Right 5 cols: Module-themed Create / Publish Form */}
                <div className="lg:col-span-5">
                  <div className="overflow-hidden rounded-[10px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
                    <div
                      className={`flex items-center gap-3 border-b border-[var(--jdh-border-subtle)] px-5 py-4 ${
                        tab === "LEAD_GEN"
                          ? "font-jdh bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]"
                          : tab === "NETWORKING"
                          ? "font-bms bg-[#FFF1F3] text-[var(--bms-accent)]"
                          : tab === "RESELLING"
                          ? "font-jdh bg-[#FFF4EF] text-[var(--jdh-accent-burnt)]"
                          : "font-jd bg-[#EEFBF0] text-[var(--jdh-accent-green)]"
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-white/80 shadow-xs">
                        <Plus className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-[16px] font-bold leading-[20px]">
                          {tab === "LEAD_GEN" && "Publish a service listing"}
                          {tab === "NETWORKING" && "Publish a networking event"}
                          {tab === "RESELLING" && "Publish a resale offer"}
                          {tab === "REFER" && "Post a referral requirement"}
                        </h2>
                        <p className="text-[12px] opacity-80">
                          Visible immediately in search & category pages
                        </p>
                      </div>
                    </div>
                    <div className="p-5">

                    {tab === "LEAD_GEN" && user.verificationStatus !== "VERIFIED" && !user.isAdmin && (
                      <div className="rounded-[10px] border border-[var(--uc-color-5)] bg-[var(--jd-bg-light-blues)] p-5 text-center">
                        <p className="text-[15px] font-bold text-[var(--jd-text-timer-countdown)]">
                          Admin Account Verification Required
                        </p>
                        <p className="mt-1.5 text-[13px] leading-[20px] text-[var(--jd-color-414e5a)]">
                          Before publishing services or appearing to customers, your account and background verification document must be approved by an administrator.
                          {user.verificationStatus === "PENDING"
                            ? " Your submission is currently under Admin review."
                            : " Please complete your Profile & Verification details first."}
                        </p>
                        <button
                          type="button"
                          onClick={() => setTab("PROFILE")}
                          className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2 text-[13px] font-bold text-[var(--uc-color-8)] hover:opacity-95"
                        >
                          <span>Go to Profile &amp; Verification</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}

                    {tab === "LEAD_GEN" && (user.verificationStatus === "VERIFIED" || user.isAdmin) && (() => {
                      const liveRank = computeProfileCompleteness({
                        ...listingForm,
                        yearsInBusiness: listingForm.yearsInBusiness
                          ? Number(listingForm.yearsInBusiness)
                          : null,
                      });
                      return (
                      <form onSubmit={submitListing} className="mt-2 space-y-3">
                        {/* Live Google My Business Profile Strength Meter */}
                        <div className="rounded-[8px] border border-[var(--jdh-border-light)] bg-[var(--jdh-surface-blue)]/60 p-3">
                          <div className="flex items-center justify-between text-[12px] font-bold text-[var(--jdh-accent-blue-dark)]">
                            <span>Search Ranking Readiness (GMB Score)</span>
                            <span>{liveRank.score} / 100</span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white">
                            <div
                              className={`h-full transition-all ${
                                liveRank.score >= 80
                                  ? "bg-[var(--jdh-accent-green)]"
                                  : liveRank.score >= 50
                                  ? "bg-[var(--jdh-accent-blue)]"
                                  : "bg-[var(--jdh-accent-orange)]"
                              }`}
                              style={{ width: `${liveRank.score}%` }}
                            />
                          </div>
                          {liveRank.missingTips.length > 0 && (
                            <p className="mt-1.5 text-[11px] text-[var(--jdh-text-secondary)]">
                              Tip to rank higher: {liveRank.missingTips.slice(0, 2).join(" · ")}
                            </p>
                          )}
                        </div>
                        <input
                          required
                          placeholder="Service title (e.g. Commercial Interior Design)"
                          value={listingForm.title}
                          onChange={(e) =>
                            setListingForm({ ...listingForm, title: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <input
                          required
                          placeholder="Company name"
                          value={listingForm.companyName}
                          onChange={(e) =>
                            setListingForm({
                              ...listingForm,
                              companyName: e.target.value,
                            })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            required
                            placeholder="Segment (e.g. Real Estate)"
                            value={listingForm.segment}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, segment: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                          <select
                            value={listingForm.audience}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, audience: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          >
                            <option value="BOTH">B2B & B2C</option>
                            <option value="B2B">B2B only</option>
                            <option value="B2C">B2C only</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <select
                            aria-label="Country"
                            value={listingForm.market}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, market: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          >
                            {COUNTRIES.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <input
                            required
                            placeholder="City (e.g. Pune)"
                            value={listingForm.city}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, city: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                        </div>
                        <input
                          required
                          placeholder="Keywords (comma-separated for SEO matching)"
                          value={listingForm.keywords}
                          onChange={(e) =>
                            setListingForm({ ...listingForm, keywords: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <input
                          required
                          placeholder="Price range (e.g. ₹25,000 – ₹1,00,000)"
                          value={listingForm.priceRange}
                          onChange={(e) =>
                            setListingForm({ ...listingForm, priceRange: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            placeholder="Contact phone with country code"
                            value={listingForm.contactPhone}
                            onChange={(e) =>
                              setListingForm({
                                ...listingForm,
                                contactPhone: e.target.value,
                              })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                          <input
                            type="email"
                            placeholder="Contact email"
                            value={listingForm.contactEmail}
                            onChange={(e) =>
                              setListingForm({
                                ...listingForm,
                                contactEmail: e.target.value,
                              })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                        </div>
                        <input
                          type="url"
                          placeholder="Website URL (optional)"
                          value={listingForm.website}
                          onChange={(e) =>
                            setListingForm({ ...listingForm, website: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            placeholder="Warranty / SLA badge (e.g. 30-Day Guarantee)"
                            value={listingForm.warrantyBadge}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, warrantyBadge: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[13px]"
                          />
                          <input
                            placeholder="Packages (e.g. Basic:₹5000, Pro:₹15000)"
                            value={listingForm.packagesText}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, packagesText: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[13px]"
                          />
                        </div>
                        <textarea
                          required
                          rows={3}
                          placeholder="Describe your service clearly..."
                          value={listingForm.description}
                          onChange={(e) =>
                            setListingForm({
                              ...listingForm,
                              description: e.target.value,
                            })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            placeholder="State / Region"
                            value={listingForm.state}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, state: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                          <input
                            placeholder="PIN / ZIP code"
                            value={listingForm.postalCode}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, postalCode: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                        </div>
                        <input
                          placeholder="Street address / locality"
                          value={listingForm.address}
                          onChange={(e) =>
                            setListingForm({ ...listingForm, address: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <input
                          placeholder="Service areas served (e.g. Baner, Koregaon Park, Pune)"
                          value={listingForm.serviceAreas}
                          onChange={(e) =>
                            setListingForm({ ...listingForm, serviceAreas: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            placeholder="Business hours (e.g. Mon–Sat 9–7)"
                            value={listingForm.businessHours}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, businessHours: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                          <input
                            type="number"
                            min={0}
                            placeholder="Years in business"
                            value={listingForm.yearsInBusiness}
                            onChange={(e) =>
                              setListingForm({ ...listingForm, yearsInBusiness: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                        </div>
                        <div className="rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-3">
                          <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                            Service Cover Image (optional)
                          </label>
                          <div className="mt-1.5 flex items-center gap-3">
                            {listingForm.imageUrl && (
                              <img
                                src={listingForm.imageUrl}
                                alt="Service preview"
                                className="h-12 w-20 shrink-0 rounded-[4px] border border-[var(--uc-color-6)] object-cover"
                              />
                            )}
                            <div className="flex-1 space-y-1.5">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleNewListingImage}
                                className="block w-full text-[12px] text-[var(--uc-color-2)] file:mr-2 file:rounded-[4px] file:border file:border-[var(--uc-color-6)] file:bg-[var(--jd-bg-light-blues)] file:px-2.5 file:py-1 file:text-[12px] file:font-semibold file:text-[var(--uc-color-1)]"
                              />
                              <input
                                placeholder="Or paste image URL (https://...)"
                                value={listingForm.imageUrl}
                                onChange={(e) =>
                                  setListingForm({ ...listingForm, imageUrl: e.target.value })
                                }
                                className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2.5 py-1.5 text-[12px]"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-3">
                          <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                            Work Portfolio Gallery (up to 5 photos, optional)
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={listingForm.galleryUrls.length >= 5}
                            onChange={handleGalleryUpload}
                            className="mt-1.5 block w-full text-[12px] text-[var(--uc-color-2)] file:mr-2 file:rounded-[4px] file:border file:border-[var(--uc-color-6)] file:bg-[var(--jd-bg-light-blues)] file:px-2.5 file:py-1 file:text-[12px] file:font-semibold file:text-[var(--uc-color-1)]"
                          />
                          {listingForm.galleryUrls.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {listingForm.galleryUrls.map((url, idx) => (
                                <div key={idx} className="relative h-12 w-16 overflow-hidden rounded-[4px] border border-[var(--uc-color-6)]">
                                  <img src={url} alt={`Gallery ${idx + 1}`} className="h-full w-full object-cover" />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setListingForm((prev) => ({
                                        ...prev,
                                        galleryUrls: prev.galleryUrls.filter((_, i) => i !== idx),
                                      }))
                                    }
                                    className="absolute right-0.5 top-0.5 rounded-full bg-black/70 px-1 text-[10px] font-bold text-white"
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <button
                          type="submit"
                          className="w-full rounded-[8px] bg-[var(--uc-color-3)] px-4 py-3 text-[15px] font-bold text-[var(--uc-color-8)] shadow-sm transition-all hover:opacity-95 active:scale-[0.99]"
                        >
                          Publish listing
                        </button>
                      </form>
                      );
                    })()}

                    {tab === "NETWORKING" && (
                      <form onSubmit={submitEvent} className="font-bms mt-1 space-y-3">
                        <div>
                          <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                            Event title *
                          </label>
                          <input
                            required
                            placeholder="e.g. Pune SaaS & RevOps Mixer"
                            value={eventForm.title}
                            onChange={(e) =>
                              setEventForm({ ...eventForm, title: e.target.value })
                            }
                            className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                              Format
                            </label>
                            <select
                              value={eventForm.mode}
                              onChange={(e) =>
                                setEventForm({ ...eventForm, mode: e.target.value })
                              }
                              className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                            >
                              <option value="OFFLINE">Offline</option>
                              <option value="ONLINE">Online</option>
                              <option value="HYBRID">Hybrid</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                              Country &amp; Currency
                            </label>
                            <select
                              aria-label="Event country"
                              value={eventForm.market}
                              onChange={(e) =>
                                setEventForm({ ...eventForm, market: e.target.value })
                              }
                              className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                            >
                              {COUNTRIES.map((c) => (
                                <option key={c.code} value={c.code}>
                                  {c.name} ({c.currency})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                              City *
                            </label>
                            <input
                              required
                              placeholder="e.g. Mumbai"
                              value={eventForm.city}
                              onChange={(e) =>
                                setEventForm({ ...eventForm, city: e.target.value })
                              }
                              className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                              Event category *
                            </label>
                            <input
                              required
                              placeholder="e.g. Tech Summit"
                              value={eventForm.category}
                              onChange={(e) =>
                                setEventForm({ ...eventForm, category: e.target.value })
                              }
                              className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                            Venue address or meeting link *
                          </label>
                          <input
                            required
                            placeholder="Hotel, convention center, or Zoom/Meet URL"
                            value={eventForm.venueOrLink}
                            onChange={(e) =>
                              setEventForm({ ...eventForm, venueOrLink: e.target.value })
                            }
                            className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                            Date &amp; start time *
                          </label>
                          <input
                            required
                            type="datetime-local"
                            value={eventForm.startAt}
                            onChange={(e) =>
                              setEventForm({ ...eventForm, startAt: e.target.value })
                            }
                            className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                              Seat capacity *
                            </label>
                            <input
                              required
                              type="number"
                              min={1}
                              placeholder="100"
                              value={eventForm.capacity}
                              onChange={(e) =>
                                setEventForm({ ...eventForm, capacity: e.target.value })
                              }
                              className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                              Ticket price (0 = Free)
                            </label>
                            <input
                              required
                              type="number"
                              min={0}
                              placeholder="0"
                              value={eventForm.ticketPrice}
                              onChange={(e) =>
                                setEventForm({ ...eventForm, ticketPrice: e.target.value })
                              }
                              className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                            Keywords *
                          </label>
                          <input
                            required
                            placeholder="networking, b2b, summit, founders"
                            value={eventForm.keywords}
                            onChange={(e) =>
                              setEventForm({ ...eventForm, keywords: e.target.value })
                            }
                            className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] font-semibold text-[var(--bms-text-primary)]">
                            Event description *
                          </label>
                          <textarea
                            required
                            rows={2}
                            placeholder="Agenda, speakers, and who should attend..."
                            value={eventForm.description}
                            onChange={(e) =>
                              setEventForm({ ...eventForm, description: e.target.value })
                            }
                            className="w-full rounded-[6px] border border-[var(--jdh-border-light)] bg-[var(--bms-white)] px-3 py-2 text-[14px] text-[var(--bms-text-primary)]"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full rounded-[8px] bg-[var(--bms-accent)] px-4 py-2.5 text-[14px] font-bold text-[var(--bms-white)] shadow-sm transition-opacity hover:opacity-95 active:scale-[0.99]"
                        >
                          Publish event
                        </button>
                      </form>
                    )}

                    {tab === "RESELLING" && (
                      <form onSubmit={submitResale} className="mt-4 space-y-3">
                        <input
                          required
                          placeholder="Resale offer title"
                          value={resaleForm.title}
                          onChange={(e) =>
                            setResaleForm({ ...resaleForm, title: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <input
                          required
                          placeholder="Original software or service maker"
                          value={resaleForm.makerName}
                          onChange={(e) =>
                            setResaleForm({ ...resaleForm, makerName: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <select
                            value={resaleForm.offerType}
                            onChange={(e) =>
                              setResaleForm({ ...resaleForm, offerType: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          >
                            <option value="SOFTWARE">Software resale</option>
                            <option value="SERVICE">Service resale</option>
                          </select>
                          <select
                            aria-label="Resale country"
                            value={resaleForm.market}
                            onChange={(e) =>
                              setResaleForm({ ...resaleForm, market: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          >
                            {COUNTRIES.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          required
                          placeholder="City"
                          value={resaleForm.city}
                          onChange={(e) =>
                            setResaleForm({ ...resaleForm, city: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <input
                          required
                          placeholder="Price label (e.g. $90 / seat / month)"
                          value={resaleForm.priceLabel}
                          onChange={(e) =>
                            setResaleForm({ ...resaleForm, priceLabel: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <input
                          placeholder="Partner margin or rebate (optional)"
                          value={resaleForm.commissionOrMargin}
                          onChange={(e) =>
                            setResaleForm({
                              ...resaleForm,
                              commissionOrMargin: e.target.value,
                            })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <input
                          required
                          placeholder="Keywords (comma-separated)"
                          value={resaleForm.keywords}
                          onChange={(e) =>
                            setResaleForm({ ...resaleForm, keywords: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <textarea
                          required
                          rows={2}
                          placeholder="What is included in this resale offer..."
                          value={resaleForm.description}
                          onChange={(e) =>
                            setResaleForm({ ...resaleForm, description: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <button
                          type="submit"
                          className="w-full rounded-[6px] bg-[var(--jdh-accent-orange)] px-4 py-2.5 text-[14px] font-bold text-[var(--jdh-bg-card)] transition-opacity hover:opacity-95"
                        >
                          Publish resale offer
                        </button>
                      </form>
                    )}

                    {tab === "REFER" && (
                      <form onSubmit={submitReferral} className="mt-4 space-y-3">
                        <input
                          required
                          placeholder="Requirement title (e.g. Need React Native team)"
                          value={referralForm.title}
                          onChange={(e) =>
                            setReferralForm({ ...referralForm, title: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            required
                            placeholder="Segment"
                            value={referralForm.segment}
                            onChange={(e) =>
                              setReferralForm({ ...referralForm, segment: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                          <select
                            aria-label="Referral country"
                            value={referralForm.market}
                            onChange={(e) =>
                              setReferralForm({ ...referralForm, market: e.target.value })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          >
                            {COUNTRIES.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          required
                          placeholder="City"
                          value={referralForm.city}
                          onChange={(e) =>
                            setReferralForm({ ...referralForm, city: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <select
                            value={referralForm.rewardType}
                            onChange={(e) =>
                              setReferralForm({
                                ...referralForm,
                                rewardType: e.target.value,
                              })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          >
                            <option value="COMMISSION">Commission</option>
                            <option value="CREDIT">Platform credit</option>
                            <option value="CUSTOM">Custom reward</option>
                          </select>
                          <input
                            required
                            placeholder="Reward (e.g. ₹15,000 or $250)"
                            value={referralForm.rewardValue}
                            onChange={(e) =>
                              setReferralForm({
                                ...referralForm,
                                rewardValue: e.target.value,
                              })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                        </div>
                        <input
                          required
                          placeholder="Keywords (comma-separated)"
                          value={referralForm.keywords}
                          onChange={(e) =>
                            setReferralForm({ ...referralForm, keywords: e.target.value })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <textarea
                          required
                          rows={2}
                          placeholder="Full requirement details..."
                          value={referralForm.requirement}
                          onChange={(e) =>
                            setReferralForm({
                              ...referralForm,
                              requirement: e.target.value,
                            })
                          }
                          className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            placeholder="Initial recipient name (optional)"
                            value={referralForm.recipientName}
                            onChange={(e) =>
                              setReferralForm({
                                ...referralForm,
                                recipientName: e.target.value,
                              })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                          <input
                            type="email"
                            placeholder="Recipient email (optional)"
                            value={referralForm.recipientEmail}
                            onChange={(e) =>
                              setReferralForm({
                                ...referralForm,
                                recipientEmail: e.target.value,
                              })
                            }
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px]"
                          />
                        </div>
                        <div className="rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-3">
                          <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                            Service Cover Image (optional)
                          </label>
                          <div className="mt-1.5 flex items-center gap-3">
                            {listingForm.imageUrl && (
                              <img
                                src={listingForm.imageUrl}
                                alt="Service preview"
                                className="h-12 w-20 shrink-0 rounded-[4px] border border-[var(--uc-color-6)] object-cover"
                              />
                            )}
                            <div className="flex-1 space-y-1.5">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleNewListingImage}
                                className="block w-full text-[12px] text-[var(--uc-color-2)] file:mr-2 file:rounded-[4px] file:border file:border-[var(--uc-color-6)] file:bg-[var(--jd-bg-light-blues)] file:px-2.5 file:py-1 file:text-[12px] file:font-semibold file:text-[var(--uc-color-1)]"
                              />
                              <input
                                placeholder="Or paste image URL (https://...)"
                                value={listingForm.imageUrl}
                                onChange={(e) =>
                                  setListingForm({ ...listingForm, imageUrl: e.target.value })
                                }
                                className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2.5 py-1.5 text-[12px]"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-3">
                          <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                            Work Portfolio Gallery (up to 5 photos, optional)
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={listingForm.galleryUrls.length >= 5}
                            onChange={handleGalleryUpload}
                            className="mt-1.5 block w-full text-[12px] text-[var(--uc-color-2)] file:mr-2 file:rounded-[4px] file:border file:border-[var(--uc-color-6)] file:bg-[var(--jd-bg-light-blues)] file:px-2.5 file:py-1 file:text-[12px] file:font-semibold file:text-[var(--uc-color-1)]"
                          />
                          {listingForm.galleryUrls.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {listingForm.galleryUrls.map((url, idx) => (
                                <div key={idx} className="relative h-12 w-16 overflow-hidden rounded-[4px] border border-[var(--uc-color-6)]">
                                  <img src={url} alt={`Gallery ${idx + 1}`} className="h-full w-full object-cover" />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setListingForm((prev) => ({
                                        ...prev,
                                        galleryUrls: prev.galleryUrls.filter((_, i) => i !== idx),
                                      }))
                                    }
                                    className="absolute right-0.5 top-0.5 rounded-full bg-black/70 px-1 text-[10px] font-bold text-white"
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <button
                          type="submit"
                          className="w-full rounded-[6px] bg-[var(--jdh-accent-green)] px-4 py-2.5 text-[14px] font-semibold text-[var(--jdh-bg-card)] transition-colors hover:bg-[var(--jdh-accent-green-bright)]"
                        >
                          Post referral requirement
                        </button>
                      </form>
                    )}
                    </div>
                  </div>
                </div>
              </div>
              </>
            )}
          </>
        )}
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(loggedInUser) => setUser(loggedInUser)}
      />
    </div>
  );
}
