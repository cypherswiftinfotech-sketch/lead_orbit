"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Eye,
  GitBranch,
  Globe,
  LayoutGrid,
  Mail,
  Menu,
  Package,
  Receipt,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { AuthModal } from "./AuthModal";
import { AdminOutreachPanel } from "./AdminOutreachPanel";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  companyName: string | null;
  role: string;
  isAdmin: boolean;
  market: string;
  city: string;
  phone?: string | null;
  address?: string | null;
  bio?: string | null;
  verificationDocType?: string | null;
  verificationDocUrl?: string | null;
  verificationStatus?: string;
  verificationNote?: string | null;
  createdAt: string;
  _count: {
    listings: number;
    sentEnquiries: number;
    organizedEvents: number;
    eventRegistrations: number;
    resaleOffers: number;
    createdReferrals: number;
    assignedReferrals: number;
  };
}

interface AdminListingRow {
  id: string;
  title: string;
  companyName: string;
  segment: string;
  audience: string;
  market: string;
  city: string;
  state: string | null;
  keywords: string;
  description: string;
  priceRange: string;
  responseTime: string;
  contactPhone: string | null;
  contactEmail: string | null;
  website: string | null;
  isVerified: boolean;
  isFeatured?: boolean;
  viewCount?: number;
  rating: number;
  reviewCount: number;
  owner: { id: string; name: string; email: string; companyName: string | null };
  _count: { enquiries: number };
}

interface AdminEnquiryRow {
  id: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string | null;
  requirement: string;
  enquiryType: string;
  preferredDate: string | null;
  budget: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
  listing: { id: string; title: string; companyName: string; city: string; market: string };
  sender: { id: string; name: string; email: string };
}

interface AdminRegistrationRow {
  id: string;
  attendeeName: string;
  attendeeEmail: string;
  ticketCode: string;
  paymentStatus: string;
  status: string;
  createdAt: string;
  event: {
    id: string;
    title: string;
    mode: string;
    city: string;
    ticketPrice: number;
    currency: string;
  };
  user: { id: string; name: string; email: string };
}

interface AdminEventRow {
  id: string;
  title: string;
  mode: string;
  market: string;
  city: string;
  venueOrLink: string;
  category: string;
  startAt: string;
  capacity: number;
  ticketPrice: number;
  currency: string;
  organizer: { id: string; name: string; email: string; companyName: string | null };
  _count: { registrations: number };
}

interface AdminResaleRow {
  id: string;
  title: string;
  makerName: string;
  offerType: string;
  audience: string;
  market: string;
  city: string;
  priceLabel: string;
  commissionOrMargin: string | null;
  reseller: { id: string; name: string; email: string; companyName: string | null };
  _count: { enquiries: number };
}

interface AdminResaleEnquiryRow {
  id: string;
  buyerName: string;
  buyerEmail: string;
  message: string;
  status: string;
  createdAt: string;
  offer: { id: string; title: string; makerName: string; priceLabel: string };
}

interface AdminReferralRow {
  id: string;
  title: string;
  requirement: string;
  segment: string;
  market: string;
  city: string;
  rewardType: string;
  rewardValue: string;
  status: string;
  creator: { id: string; name: string; email: string };
  assignee: { id: string; name: string; email: string } | null;
  hops: Array<{ id: string; toName: string; toEmail: string; note: string | null }>;
}

interface AdminNotificationRow {
  id: string;
  toEmail: string;
  subject: string;
  body: string;
  eventType: string;
  status: string;
  error: string | null;
  createdAt: string;
}

interface AdminBusinessClaimRow {
  id: string;
  claimantRole: string;
  verificationMethod: string;
  businessRegNumber: string | null;
  businessPhone: string | null;
  businessEmail: string | null;
  proofDocType: string;
  proofDocUrl: string | null;
  notes: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
  directory: {
    id: string;
    name: string;
    city: string;
    area: string | null;
    address: string | null;
    phone: string | null;
    website: string | null;
    categorySlug: string;
    claimStatus: string;
  };
  claimant: {
    id: string;
    name: string;
    email: string;
    companyName: string | null;
  };
}

interface AdminPayload {
  users: AdminUserRow[];
  listings: AdminListingRow[];
  enquiries: AdminEnquiryRow[];
  events: AdminEventRow[];
  registrations: AdminRegistrationRow[];
  resales: AdminResaleRow[];
  resaleEnquiries: AdminResaleEnquiryRow[];
  referrals: AdminReferralRow[];
  notifications: AdminNotificationRow[];
  businessClaims?: AdminBusinessClaimRow[];
}

type AdminTab =
  | "USERS"
  | "CLAIMS"
  | "OUTREACH"
  | "LISTINGS"
  | "BOOKINGS"
  | "TRANSACTIONS"
  | "RESELLING"
  | "REFERRALS"
  | "EMAILS"
  | "CATEGORIES"
  | "SOCIAL";

interface AdminCategoryRow {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  subcategories?: string;
  audience: string;
  href: string;
  imageUrl: string;
  heroImageUrl?: string | null;
  kind: string;
  sortOrder: number;
}

type InspectedItem =
  | { kind: "USER"; item: AdminUserRow }
  | { kind: "LISTING"; item: AdminListingRow }
  | { kind: "ENQUIRY"; item: AdminEnquiryRow }
  | { kind: "REGISTRATION"; item: AdminRegistrationRow }
  | { kind: "REFERRAL"; item: AdminReferralRow }
  | null;

export function AdminClient({
  initialUser,
}: {
  initialUser: UserProfile | null;
}) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [data, setData] = useState<AdminPayload | null>(null);
  const [tab, setTab] = useState<AdminTab>("USERS");
  const [menuOpen, setMenuOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(Boolean(initialUser?.isAdmin));
  const [error, setError] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [inspected, setInspected] = useState<InspectedItem>(null);
  const [verifyNote, setVerifyNote] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [socialForm, setSocialForm] = useState({
    facebookUrl: "",
    instagramUrl: "",
    twitterUrl: "",
    linkedinUrl: "",
    youtubeUrl: "",
  });
  const [socialSaving, setSocialSaving] = useState(false);
  const [socialSavedMsg, setSocialSavedMsg] = useState<string | null>(null);
  const [categories, setCategories] = useState<AdminCategoryRow[]>([]);
  const [catSaving, setCatSaving] = useState(false);
  const [catMsg, setCatMsg] = useState<string | null>(null);
  const [catForm, setCatForm] = useState<{
    id: string | null;
    name: string;
    slug: string;
    tagline: string;
    subcategories: string;
    audience: "B2B" | "B2C" | "B2B & B2C";
    kind: "SECTION" | "SECTOR";
    href: string;
    imageUrl: string;
    heroImageUrl: string;
    sortOrder: number;
  }>({
    id: null,
    name: "",
    slug: "",
    tagline: "",
    subcategories: "",
    audience: "B2B & B2C",
    kind: "SECTOR",
    href: "",
    imageUrl: "",
    heroImageUrl: "",
    sortOrder: 10,
  });
  const [osmCategory, setOsmCategory] = useState("cafe");
  const [osmCity, setOsmCity] = useState("Mumbai");
  const [osmMarket, setOsmMarket] = useState("IN");
  const [osmLimit, setOsmLimit] = useState(20);
  const [osmBusy, setOsmBusy] = useState(false);
  const [osmMsg, setOsmMsg] = useState<string | null>(null);

  async function handleOsmImport(e: React.FormEvent) {
    e.preventDefault();
    if (!osmCity.trim()) return;
    setOsmBusy(true);
    setOsmMsg(null);
    try {
      const res = await fetch("/api/admin/directory-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categorySlug: osmCategory,
          city: osmCity.trim(),
          market: osmMarket,
          limit: osmLimit,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOsmMsg(json.error || "Import failed.");
      } else {
        const r = json.result;
        setOsmMsg(
          `Imported ${r.createdCount} new & updated ${r.updatedCount} existing ${r.categorySlug} businesses in ${r.city} (fetched ${r.totalFetched} from OpenStreetMap).`
        );
      }
    } catch {
      setOsmMsg("Network error during OpenStreetMap import.");
    } finally {
      setOsmBusy(false);
    }
  }

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin");
      if (res.status === 401 || res.status === 403) {
        const json = await res.json();
        setError(json.error ?? "Admin access required.");
        setData(null);
        return;
      }
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error ?? "Failed to load admin data.");
      }
      const json = (await res.json()) as AdminPayload & {
        socialSettings?: {
          facebookUrl?: string | null;
          instagramUrl?: string | null;
          twitterUrl?: string | null;
          linkedinUrl?: string | null;
          youtubeUrl?: string | null;
        } | null;
        categories?: AdminCategoryRow[];
      };
      setData(json);
      if (json.socialSettings) {
        setSocialForm({
          facebookUrl: json.socialSettings.facebookUrl ?? "",
          instagramUrl: json.socialSettings.instagramUrl ?? "",
          twitterUrl: json.socialSettings.twitterUrl ?? "",
          linkedinUrl: json.socialSettings.linkedinUrl ?? "",
          youtubeUrl: json.socialSettings.youtubeUrl ?? "",
        });
      }
      if (Array.isArray(json.categories)) {
        setCategories(json.categories);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load admin panel data.");
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleCategoryImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCatMsg("Uploading image to Cloudinary...");
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const scale = Math.min(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        const dataUrl = canvas.toDataURL("image/png");
        try {
          const upRes = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dataUrl, folder: "lead-orbit/categories" }),
          });
          const upJson = await upRes.json();
          if (upRes.ok && upJson?.url) {
            setCatForm((prev) => ({ ...prev, imageUrl: upJson.url }));
            setCatMsg("Image uploaded to Cloudinary! Click Save/Update to apply.");
          } else {
            setError(upJson?.error ?? "Cloudinary upload failed.");
            setCatMsg(null);
          }
        } catch {
          setError("Failed to upload image.");
          setCatMsg(null);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleHeroImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCatMsg("Uploading hero image to Cloudinary...");
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const targetW = 800;
        const targetH = 450;
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (targetW - w) / 2, (targetH - h) / 2, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        try {
          const upRes = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dataUrl, folder: "lead-orbit/heroes" }),
          });
          const upJson = await upRes.json();
          if (upRes.ok && upJson?.url) {
            setCatForm((prev) => ({ ...prev, heroImageUrl: upJson.url }));
            setCatMsg("Hero image uploaded to Cloudinary! Click Save/Update to apply.");
          } else {
            setError(upJson?.error ?? "Cloudinary hero upload failed.");
            setCatMsg(null);
          }
        } catch {
          setError("Failed to upload hero image.");
          setCatMsg(null);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function resetCatForm() {
    setCatForm({
      id: null,
      name: "",
      slug: "",
      tagline: "",
      subcategories: "",
      audience: "B2B & B2C",
      kind: "SECTOR",
      href: "",
      imageUrl: "",
      heroImageUrl: "",
      sortOrder: categories.length + 1,
    });
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    setCatSaving(true);
    setCatMsg(null);
    setError(null);
    try {
      const isEdit = Boolean(catForm.id);
      const res = await fetch("/api/categories", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(catForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save category.");
        return;
      }
      setCatMsg(isEdit ? "Category updated." : "Category created.");
      resetCatForm();
      void loadAdmin();
    } finally {
      setCatSaving(false);
    }
  }

  async function deleteCategory(id: string, name: string) {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    const res = await fetch(`/api/categories?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (catForm.id === id) resetCatForm();
      void loadAdmin();
    }
  }

  async function saveSocialLinks(e: React.FormEvent) {
    e.preventDefault();
    setSocialSaving(true);
    setSocialSavedMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/settings/social", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(socialForm),
      });
      if (!res.ok) {
        const j = await res.json();
        setError(j.error ?? "Failed to save social links.");
        return;
      }
      setSocialSavedMsg("Footer social media links saved and live across the site.");
    } finally {
      setSocialSaving(false);
    }
  }

  useEffect(() => {
    if (user?.isAdmin) {
      void loadAdmin();
    } else {
      setLoading(false);
    }
  }, [user, loadAdmin]);

  async function toggleVerified(id: string) {
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TOGGLE_VERIFIED", id }),
    });
    if (res.ok) void loadAdmin();
  }

  async function toggleFeatured(id: string) {
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TOGGLE_FEATURED", id }),
    });
    if (res.ok) void loadAdmin();
  }

  async function verifyUserAccount(
    id: string,
    verificationStatus: "VERIFIED" | "REJECTED"
  ) {
    setVerifying(true);
    try {
      const res = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "VERIFY_USER",
          id,
          verificationStatus,
          verificationNote: verifyNote,
        }),
      });
      if (res.ok) {
        setVerifyNote("");
        setInspected(null);
        void loadAdmin();
      }
    } finally {
      setVerifying(false);
    }
  }

  async function updateStatus(kind: "ENQUIRY_STATUS" | "REFERRAL_STATUS", id: string, status: string) {
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, status }),
    });
    if (res.ok) void loadAdmin();
  }

  async function deleteRecord(
    kind:
      | "USER"
      | "LISTING"
      | "ENQUIRY"
      | "EVENT"
      | "REGISTRATION"
      | "RESALE"
      | "REFERRAL",
    id: string,
    label: string
  ) {
    if (!window.confirm(`Delete ${label}? This action cannot be undone.`)) {
      return;
    }
    setError(null);
    const res = await fetch("/api/admin", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Failed to delete record.");
      return;
    }
    void loadAdmin();
  }

  const q = filter.trim().toLowerCase();

  return (
    <div className="min-h-screen bg-[var(--jdh-bg-page)]">
      <header className="font-jd sticky top-0 z-30 border-b border-[var(--uc-color-6)] bg-[var(--uc-color-8)] shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/explore"
              className="flex items-center gap-1.5 rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] px-3 py-1.5 text-[13px] font-semibold text-[var(--jd-text-timer-countdown)] transition-colors hover:border-[var(--jd-bg-dc-primary)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to platform</span>
            </Link>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-0.5">
                <img
                  src="/lead-orbit-logo.jpg"
                  alt="Lead Orbit"
                  className="h-7 w-7 scale-125 object-contain"
                />
              </span>
              <h1 className="text-[18px] font-bold text-[var(--jd-text-timer-countdown)]">
                Lead Orbit Admin Panel
              </h1>
              <span className="hidden rounded-[200px] bg-[var(--jd-bg-blog-card-3)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--uc-color-3)] sm:inline-block">
                Admin Console
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--jd-color-414e5a)] transition-colors hover:bg-[var(--jd-bg-hover)]"
            >
              My Dashboard
            </Link>
            {user ? (
              <span className="inline-flex items-center gap-1.5 rounded-[200px] bg-[var(--jd-bg-light-blues)] px-3 py-1.5 text-[12px] font-bold text-[var(--jd-text-timer-countdown)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--uc-color-3)]" />
                {user.name} {user.isAdmin ? "(Admin)" : "(Not Admin)"}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-[8px] bg-[var(--uc-color-3)] px-4 py-1.5 text-[14px] font-semibold text-[var(--uc-color-8)]"
              >
                Sign in as Admin
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="font-uc mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {!user || !user.isAdmin ? (
          <div className="mx-auto max-w-lg rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-8 text-center shadow-[var(--jd-shadow-sm)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-[20px] font-bold text-[var(--uc-color-1)]">
              Admin sign-in required
            </h2>
            <p className="mt-2 text-[14px] text-[var(--uc-color-4)]">
              {user && !user.isAdmin
                ? `Signed in as ${user.email}, which does not have admin privileges. Sign in with an Admin account to inspect all users, businesses, bookings, and transactions.`
                : "Sign in with an admin account to inspect all users, listed businesses, bookings, ticket transactions, resale offers, and referrals."}
            </p>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="mt-5 rounded-[8px] bg-[var(--uc-color-3)] px-6 py-2.5 text-[14px] font-semibold text-[var(--uc-color-8)] shadow-xs transition-opacity hover:opacity-95"
            >
              Sign in as Admin
            </button>
          </div>
        ) : loading ? (
          <div className="h-64 animate-pulse rounded-[10px] bg-[var(--jd-bg-shimmer-highlight)]" />
        ) : !data ? (
          <div className="mx-auto max-w-lg rounded-[12px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-6 text-center">
            <p className="text-[15px] font-semibold text-[var(--color-error)]">
              {error ?? "Could not load admin panel data."}
            </p>
            <button
              type="button"
              onClick={() => void loadAdmin()}
              className="mt-4 rounded-[8px] bg-[var(--uc-color-3)] px-5 py-2 text-[13px] font-semibold text-[var(--uc-color-8)]"
            >
              Retry loading Admin Panel
            </button>
          </div>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-[8px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-3 text-[14px] text-[var(--color-error)]"
              >
                {error}
              </div>
            )}

            {/* KPI Overview — Elevated Interactive Metric Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {(
                [
                  {
                    label: "Users",
                    value: data.users.length,
                    icon: Users,
                    targetTab: "USERS" as AdminTab,
                    bar: "bg-[var(--uc-color-3)]",
                    iconBg: "bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]",
                  },
                  {
                    label: "Businesses & Services",
                    value: data.listings.length,
                    icon: Briefcase,
                    targetTab: "LISTINGS" as AdminTab,
                    bar: "bg-[var(--jd-bg-dc-primary)]",
                    iconBg: "bg-[var(--jd-bg-light-blues)] text-[var(--jd-bg-dc-primary)]",
                  },
                  {
                    label: "Bookings & Leads",
                    value: data.enquiries.length,
                    icon: Calendar,
                    targetTab: "BOOKINGS" as AdminTab,
                    bar: "bg-[var(--jd-bg-green)]",
                    iconBg: "bg-[#ECFDF3] text-[var(--jd-bg-green)]",
                  },
                  {
                    label: "Ticket & Resale Txns",
                    value: data.registrations.length + data.resaleEnquiries.length,
                    icon: Receipt,
                    targetTab: "TRANSACTIONS" as AdminTab,
                    bar: "bg-[var(--jdh-accent-burnt)]",
                    iconBg: "bg-[var(--jd-bg-avatar-odd)] text-[var(--jdh-accent-burnt)]",
                  },
                  {
                    label: "Tracked Referrals",
                    value: data.referrals.length,
                    icon: GitBranch,
                    targetTab: "REFERRALS" as AdminTab,
                    bar: "bg-[var(--jd-text-timer-countdown)]",
                    iconBg: "bg-[var(--jd-bg-progress-track)] text-[var(--jd-text-timer-countdown)]",
                  },
                ]
              ).map((stat) => {
                const Icon = stat.icon;
                const isActive = tab === stat.targetTab;
                return (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => setTab(stat.targetTab)}
                    className={`group overflow-hidden rounded-[10px] border bg-[var(--uc-color-8)] text-left shadow-[var(--jd-shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 ${
                      isActive
                        ? "border-[var(--uc-color-3)] ring-1 ring-[var(--uc-color-5)]"
                        : "border-[var(--uc-color-6)]"
                    }`}
                  >
                    <div className={`h-1 w-full ${stat.bar}`} />
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-[var(--uc-color-4)]">
                          {stat.label}
                        </span>
                        <span className={`flex h-8 w-8 items-center justify-center rounded-[8px] ${stat.iconBg}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2 text-[28px] font-bold leading-[32px] text-[var(--uc-color-1)]">
                        {stat.value}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Menu + Active Section + Search Filter Toolbar */}
            {(() => {
              const menuGroups: Array<{
                heading: string;
                items: Array<{ id: AdminTab; label: string; count?: number; icon: React.ComponentType<{ className?: string }> }>;
              }> = [
                {
                  heading: "Data & Operations",
                  items: [
                    { id: "USERS", label: "Users", count: data.users.length, icon: Users },
                    {
                      id: "CLAIMS",
                      label: "Business Claims",
                      count: (data.businessClaims ?? []).filter((c) => c.status === "PENDING").length,
                      icon: CheckCircle2,
                    },
                    {
                      id: "OUTREACH",
                      label: "Vendor Outreach",
                      icon: Mail,
                    },
                    { id: "LISTINGS", label: "Businesses & Services", count: data.listings.length, icon: Briefcase },
                    { id: "BOOKINGS", label: "Bookings & Leads", count: data.enquiries.length, icon: Calendar },
                    { id: "TRANSACTIONS", label: "Events & Tickets", count: data.registrations.length, icon: Receipt },
                    { id: "RESELLING", label: "Reselling", count: data.resales.length, icon: Package },
                    { id: "REFERRALS", label: "Referrals", count: data.referrals.length, icon: GitBranch },
                    { id: "EMAILS", label: "Email Logs", count: data.notifications?.length ?? 0, icon: Mail },
                  ],
                },
                {
                  heading: "Platform Configuration",
                  items: [
                    { id: "CATEGORIES", label: "Categories & Subcategories", count: categories.length, icon: LayoutGrid },
                    { id: "SOCIAL", label: "Footer & Social Links", icon: Globe },
                  ],
                },
              ];
              const allItems = menuGroups.flatMap((g) => g.items);
              const activeItem = allItems.find((i) => i.id === tab) ?? allItems[0];
              const ActiveIcon = activeItem.icon;

              return (
                <div className="relative mt-6 rounded-[10px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-4 shadow-[var(--jd-shadow-sm)]">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="relative flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        aria-expanded={menuOpen}
                        aria-haspopup="menu"
                        onClick={() => setMenuOpen((prev) => !prev)}
                        className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2 text-[13px] font-semibold text-[var(--uc-color-8)] shadow-xs transition-all hover:opacity-95 active:scale-[0.99]"
                      >
                        <Menu className="h-4 w-4" />
                        <span>Menu</span>
                        <ChevronDown className={`h-4 w-4 transition-transform duration-150 ${menuOpen ? "rotate-180" : ""}`} />
                      </button>

                      <div className="flex items-center gap-2 rounded-[200px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] px-3.5 py-1.5">
                        <ActiveIcon className="h-4 w-4 text-[var(--uc-color-3)]" />
                        <span className="text-[13px] font-bold text-[var(--jd-text-timer-countdown)]">
                          {activeItem.label}
                        </span>
                        {typeof activeItem.count === "number" && (
                          <span className="rounded-[200px] bg-[var(--uc-color-8)] px-2 py-0.5 text-[11px] font-bold text-[var(--uc-color-3)]">
                            {activeItem.count}
                          </span>
                        )}
                      </div>

                      {menuOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-30"
                            onClick={() => setMenuOpen(false)}
                            aria-hidden="true"
                          />
                          <div
                            role="menu"
                            aria-label="Admin sections menu"
                            className="absolute left-0 top-12 z-40 w-72 overflow-hidden rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-2 shadow-xl"
                          >
                            {menuGroups.map((group, gIdx) => (
                              <div key={group.heading} className={gIdx > 0 ? "mt-2 border-t border-[var(--uc-color-7)] pt-2" : ""}>
                                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
                                  {group.heading}
                                </p>
                                <div className="space-y-0.5">
                                  {group.items.map((item) => {
                                    const ItemIcon = item.icon;
                                    const isSelected = tab === item.id;
                                    return (
                                      <button
                                        key={item.id}
                                        role="menuitem"
                                        type="button"
                                        onClick={() => {
                                          setTab(item.id);
                                          setMenuOpen(false);
                                        }}
                                        className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
                                          isSelected
                                            ? "bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]"
                                            : "text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                                        }`}
                                      >
                                        <span className="flex items-center gap-2.5">
                                          <ItemIcon className={`h-4 w-4 ${isSelected ? "text-[var(--uc-color-3)]" : "text-[var(--uc-color-4)]"}`} />
                                          <span>{item.label}</span>
                                        </span>
                                        {typeof item.count === "number" && (
                                          <span className={`rounded-[200px] px-2 py-0.5 text-[11px] font-bold ${
                                            isSelected
                                              ? "bg-[var(--uc-color-3)] text-[var(--uc-color-8)]"
                                              : "bg-[var(--uc-color-7)] text-[var(--uc-color-2)]"
                                          }`}>
                                            {item.count}
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2 rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)]/60 px-3 py-2 focus-within:border-[var(--uc-color-3)] focus-within:bg-[var(--uc-color-8)] sm:w-64">
                      <Search className="h-4 w-4 text-[var(--uc-color-4)]" />
                      <input
                        type="text"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        placeholder="Filter records..."
                        className="w-full bg-transparent text-[13px] text-[var(--uc-color-1)] placeholder:text-[var(--uc-color-4)] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Tab Tables */}
            <div className="mt-5 overflow-x-auto rounded-[10px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] shadow-[var(--jd-shadow-sm)]">
              {tab === "USERS" && (
                <table className="min-w-[680px] w-full text-left text-[13px]">
                  <thead className="bg-[var(--jd-bg-light-blues)] text-[12px] font-semibold text-[var(--uc-color-2)]">
                    <tr>
                      <th className="px-4 py-3">Name & Email</th>
                      <th className="px-4 py-3">Company</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Market / City</th>
                      <th className="px-4 py-3">Activity</th>
                      <th className="px-4 py-3">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--uc-color-7)]">
                    {data.users
                      .filter(
                        (u) =>
                          !q ||
                          u.name.toLowerCase().includes(q) ||
                          u.email.toLowerCase().includes(q) ||
                          (u.companyName ?? "").toLowerCase().includes(q) ||
                          u.city.toLowerCase().includes(q)
                      )
                      .map((u) => (
                        <tr key={u.id} className="hover:bg-[var(--jd-bg-light-blues)]/50">
                          <td className="px-4 py-3">
                            <p className="font-bold text-[var(--uc-color-1)]">
                              {u.name} {u.isAdmin && "· Admin"}
                            </p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">{u.email}</p>
                          </td>
                          <td className="px-4 py-3 text-[var(--uc-color-2)]">
                            {u.companyName ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-[4px] bg-[var(--jd-bg-progress-track)] px-2 py-0.5 text-[11px] font-semibold text-[var(--jd-text-timer-countdown)]">
                                {u.role}
                              </span>
                              <span
                                className={`rounded-[200px] px-2 py-0.5 text-[10px] font-bold ${
                                  u.verificationStatus === "VERIFIED"
                                    ? "bg-[#ECFDF3] text-[var(--jd-bg-green)]"
                                    : u.verificationStatus === "PENDING"
                                      ? "bg-[var(--jd-bg-light-blues)] text-[var(--jd-bg-dc-primary-hover)]"
                                      : u.verificationStatus === "REJECTED"
                                        ? "bg-[var(--color-error-bg)] text-[var(--color-error)]"
                                        : "bg-[var(--uc-color-7)] text-[var(--uc-color-4)]"
                                }`}
                              >
                                {u.verificationStatus ?? "UNVERIFIED"}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[var(--uc-color-2)]">
                            {u.city} ({u.market})
                          </td>
                          <td className="px-4 py-3 text-[12px] text-[var(--uc-color-4)]">
                            {u._count.listings} listings · {u._count.sentEnquiries} enquiries ·{" "}
                            {u._count.eventRegistrations} tickets
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setInspected({ kind: "USER", item: u })}
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--uc-color-6)] px-2.5 py-1 text-[12px] font-semibold text-[var(--uc-color-3)] hover:bg-[var(--jd-bg-hover)]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Inspect</span>
                              </button>
                              {u.id !== user.id && (
                                <button
                                  type="button"
                                  onClick={() => void deleteRecord("USER", u.id, `user ${u.email}`)}
                                  className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-error)] hover:opacity-90"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {tab === "LISTINGS" && (
                <table className="min-w-[680px] w-full text-left text-[13px]">
                  <thead className="bg-[var(--jd-bg-light-blues)] text-[12px] font-semibold text-[var(--uc-color-2)]">
                    <tr>
                      <th className="px-4 py-3">Business & Service</th>
                      <th className="px-4 py-3">Segment / Audience</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">Verified &amp; Spotlight</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--uc-color-7)]">
                    {data.listings
                      .filter(
                        (l) =>
                          !q ||
                          l.title.toLowerCase().includes(q) ||
                          l.companyName.toLowerCase().includes(q) ||
                          l.city.toLowerCase().includes(q) ||
                          l.segment.toLowerCase().includes(q)
                      )
                      .map((l) => (
                        <tr key={l.id} className="hover:bg-[var(--jd-bg-light-blues)]/50">
                          <td className="px-4 py-3">
                            <p className="font-bold text-[var(--uc-color-1)]">{l.title}</p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">
                              {l.companyName} · {l._count.enquiries} enquiries · {l.viewCount ?? 0} views
                            </p>
                          </td>
                          <td className="px-4 py-3 text-[var(--uc-color-2)]">
                            {l.segment} ({l.audience})
                          </td>
                          <td className="px-4 py-3 text-[var(--uc-color-2)]">
                            {l.city} ({l.market})
                          </td>
                          <td className="px-4 py-3 text-[12px] text-[var(--uc-color-4)]">
                            <p>{l.contactPhone ?? "—"}</p>
                            <p>{l.contactEmail ?? l.owner.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void toggleVerified(l.id)}
                                className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[11px] font-semibold ${
                                  l.isVerified
                                    ? "bg-[var(--jd-bg-light-blues)] text-[var(--jd-bg-green)]"
                                    : "bg-[var(--jd-bg-hover)] text-[var(--uc-color-4)]"
                                }`}
                              >
                                <BadgeCheck className="h-3.5 w-3.5" />
                                {l.isVerified ? "Verified" : "Unverified"}
                              </button>
                              <button
                                type="button"
                                onClick={() => void toggleFeatured(l.id)}
                                className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[11px] font-semibold ${
                                  l.isFeatured
                                    ? "bg-[#FFF4EF] text-[var(--jdh-accent-orange)]"
                                    : "bg-[var(--jd-bg-hover)] text-[var(--uc-color-4)]"
                                }`}
                              >
                                {l.isFeatured ? "★ Featured" : "☆ Feature"}
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setInspected({ kind: "LISTING", item: l })}
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--uc-color-6)] px-2.5 py-1 text-[12px] font-semibold text-[var(--uc-color-3)] hover:bg-[var(--jd-bg-hover)]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Inspect</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void deleteRecord("LISTING", l.id, `listing "${l.title}"`)
                                }
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-error)] hover:opacity-90"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {tab === "BOOKINGS" && (
                <table className="min-w-[680px] w-full text-left text-[13px]">
                  <thead className="bg-[var(--jd-bg-light-blues)] text-[12px] font-semibold text-[var(--uc-color-2)]">
                    <tr>
                      <th className="px-4 py-3">Type & Preferred Date</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Business & Service</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--uc-color-7)]">
                    {data.enquiries
                      .filter(
                        (e) =>
                          !q ||
                          e.senderName.toLowerCase().includes(q) ||
                          e.listing.companyName.toLowerCase().includes(q) ||
                          e.requirement.toLowerCase().includes(q)
                      )
                      .map((e) => (
                        <tr key={e.id} className="hover:bg-[var(--jd-bg-light-blues)]/50">
                          <td className="px-4 py-3">
                            <span className="rounded-[4px] bg-[var(--jd-bg-blog-card-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--jd-text-timer-countdown)]">
                              {e.enquiryType.replace("_", " ")}
                            </span>
                            {e.preferredDate && (
                              <p className="mt-1 text-[12px] text-[var(--uc-color-4)]">
                                {e.preferredDate}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--uc-color-1)]">
                              {e.senderName}
                            </p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">
                              {e.senderEmail}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--uc-color-1)]">
                              {e.listing.companyName}
                            </p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">
                              {e.listing.title} ({e.listing.city})
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-block rounded-[200px] bg-[var(--jd-bg-light-blues)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--jd-text-timer-countdown)]">
                              {e.status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setInspected({ kind: "ENQUIRY", item: e })}
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--uc-color-6)] px-2.5 py-1 text-[12px] font-semibold text-[var(--uc-color-3)] hover:bg-[var(--jd-bg-hover)]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Inspect</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void deleteRecord("ENQUIRY", e.id, `booking/lead from ${e.senderName}`)
                                }
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-error)] hover:opacity-90"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {tab === "TRANSACTIONS" && (
                <table className="min-w-[680px] w-full text-left text-[13px]">
                  <thead className="bg-[var(--jd-bg-light-blues)] text-[12px] font-semibold text-[var(--uc-color-2)]">
                    <tr>
                      <th className="px-4 py-3">Ticket Code</th>
                      <th className="px-4 py-3">Attendee</th>
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Amount & Payment</th>
                      <th className="px-4 py-3">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--uc-color-7)]">
                    {data.registrations
                      .filter(
                        (r) =>
                          !q ||
                          r.ticketCode.toLowerCase().includes(q) ||
                          r.attendeeName.toLowerCase().includes(q) ||
                          r.event.title.toLowerCase().includes(q)
                      )
                      .map((r) => (
                        <tr key={r.id} className="hover:bg-[var(--jd-bg-light-blues)]/50">
                          <td className="px-4 py-3 font-bold text-[var(--uc-color-3)]">
                            {r.ticketCode}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--uc-color-1)]">
                              {r.attendeeName}
                            </p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">
                              {r.attendeeEmail}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--uc-color-1)]">
                              {r.event.title}
                            </p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">
                              {r.event.mode} · {r.event.city}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--uc-color-1)]">
                              {r.event.ticketPrice === 0
                                ? "Free"
                                : `${r.event.currency} ${r.event.ticketPrice}`}
                            </p>
                            <p className="text-[11px] font-semibold text-[var(--jd-bg-green)]">
                              {r.paymentStatus} · {r.status}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setInspected({ kind: "REGISTRATION", item: r })}
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--uc-color-6)] px-2.5 py-1 text-[12px] font-semibold text-[var(--uc-color-3)] hover:bg-[var(--jd-bg-hover)]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Inspect</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void deleteRecord("REGISTRATION", r.id, `ticket ${r.ticketCode}`)
                                }
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-error)] hover:opacity-90"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {tab === "RESELLING" && (
                <table className="min-w-[680px] w-full text-left text-[13px]">
                  <thead className="bg-[var(--jd-bg-light-blues)] text-[12px] font-semibold text-[var(--uc-color-2)]">
                    <tr>
                      <th className="px-4 py-3">Offer & Maker</th>
                      <th className="px-4 py-3">Reseller</th>
                      <th className="px-4 py-3">Type / Market</th>
                      <th className="px-4 py-3">Pricing & Margin</th>
                      <th className="px-4 py-3">Buyer Requests</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--uc-color-7)]">
                    {data.resales
                      .filter(
                        (r) =>
                          !q ||
                          r.title.toLowerCase().includes(q) ||
                          r.makerName.toLowerCase().includes(q)
                      )
                      .map((r) => (
                        <tr key={r.id} className="hover:bg-[var(--jd-bg-light-blues)]/50">
                          <td className="px-4 py-3">
                            <p className="font-bold text-[var(--uc-color-1)]">{r.title}</p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">
                              Maker: {r.makerName}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--uc-color-1)]">
                              {r.reseller.companyName ?? r.reseller.name}
                            </p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">
                              {r.reseller.email}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-[var(--uc-color-2)]">
                            {r.offerType} · {r.city} ({r.market})
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--uc-color-1)]">
                              {r.priceLabel}
                            </p>
                            <p className="text-[12px] text-[var(--jd-text-discount-off)]">
                              {r.commissionOrMargin ?? "—"}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[var(--uc-color-3)]">
                                {r._count.enquiries} request(s)
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  void deleteRecord("RESALE", r.id, `resale offer "${r.title}"`)
                                }
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-error)] hover:opacity-90"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {tab === "REFERRALS" && (
                <table className="min-w-[680px] w-full text-left text-[13px]">
                  <thead className="bg-[var(--jd-bg-light-blues)] text-[12px] font-semibold text-[var(--uc-color-2)]">
                    <tr>
                      <th className="px-4 py-3">Requirement</th>
                      <th className="px-4 py-3">Creator → Assignee</th>
                      <th className="px-4 py-3">Reward</th>
                      <th className="px-4 py-3">Hops</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--uc-color-7)]">
                    {data.referrals
                      .filter(
                        (r) =>
                          !q ||
                          r.title.toLowerCase().includes(q) ||
                          r.segment.toLowerCase().includes(q)
                      )
                      .map((r) => (
                        <tr key={r.id} className="hover:bg-[var(--jd-bg-light-blues)]/50">
                          <td className="px-4 py-3">
                            <p className="font-bold text-[var(--uc-color-1)]">{r.title}</p>
                            <p className="text-[12px] text-[var(--uc-color-4)]">
                              {r.segment} · {r.city} ({r.market})
                            </p>
                          </td>
                          <td className="px-4 py-3 text-[12px] text-[var(--uc-color-2)]">
                            {r.creator.name} → {r.assignee?.name ?? "Unassigned"}
                          </td>
                          <td className="px-4 py-3 text-[12px] font-semibold text-[var(--jd-bg-green)]">
                            {r.rewardValue} ({r.rewardType})
                          </td>
                          <td className="px-4 py-3 text-[12px] text-[var(--uc-color-4)]">
                            {r.hops.length} hop(s)
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-block rounded-[200px] bg-[var(--jd-bg-blog-card-3)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--uc-color-3)]">
                              {r.status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setInspected({ kind: "REFERRAL", item: r })}
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--uc-color-6)] px-2.5 py-1 text-[12px] font-semibold text-[var(--uc-color-3)] hover:bg-[var(--jd-bg-hover)]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Inspect</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void deleteRecord("REFERRAL", r.id, `referral "${r.title}"`)
                                }
                                className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-error)] hover:opacity-90"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {tab === "EMAILS" && (
                <table className="min-w-[680px] w-full text-left text-[13px]">
                  <thead className="bg-[var(--jd-bg-light-blues)] text-[12px] font-semibold text-[var(--uc-color-2)]">
                    <tr>
                      <th className="px-4 py-3">Recipient</th>
                      <th className="px-4 py-3">Event Type</th>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--uc-color-7)]">
                    {(data.notifications ?? [])
                      .filter(
                        (n) =>
                          !q ||
                          n.toEmail.toLowerCase().includes(q) ||
                          n.subject.toLowerCase().includes(q) ||
                          n.eventType.toLowerCase().includes(q)
                      )
                      .map((n) => (
                        <tr key={n.id} className="hover:bg-[var(--jd-bg-light-blues)]/50">
                          <td className="px-4 py-3 font-semibold text-[var(--uc-color-1)]">
                            {n.toEmail}
                          </td>
                          <td className="px-4 py-3 text-[12px] text-[var(--uc-color-4)]">
                            {n.eventType}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--uc-color-1)]">{n.subject}</p>
                            <p className="line-clamp-1 text-[12px] text-[var(--uc-color-4)]">
                              {n.body}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-[4px] px-2 py-0.5 text-[11px] font-semibold ${
                                n.status === "SENT"
                                  ? "bg-[var(--jd-bg-light-blues)] text-[var(--jd-bg-green)]"
                                  : n.status === "FAILED"
                                  ? "bg-[var(--color-error-bg)] text-[var(--color-error)]"
                                  : "bg-[var(--jd-bg-avatar-odd)] text-[var(--jd-text-discount-off)]"
                              }`}
                            >
                              {n.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {tab === "CATEGORIES" && (
                <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
                  {/* Category Create / Edit Form */}
                  <form
                    onSubmit={saveCategory}
                    className="space-y-4 rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] p-5 lg:col-span-5"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-[16px] font-bold text-[var(--uc-color-1)]">
                        {catForm.id ? "Edit Category" : "Create New Category"}
                      </h2>
                      {catForm.id && (
                        <button
                          type="button"
                          onClick={resetCatForm}
                          className="text-[12px] font-semibold text-[var(--uc-color-3)] hover:underline"
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                        Category Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={catForm.name}
                        onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                        placeholder="e.g. Healthcare & Wellness"
                        className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                      />
                    </div>

                    {!catForm.id && (
                      <div>
                        <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                          Slug (optional, auto-generated if empty)
                        </label>
                        <input
                          type="text"
                          value={catForm.slug}
                          onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                          placeholder="e.g. healthcare-wellness"
                          className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                        Tagline / Description
                      </label>
                      <input
                        type="text"
                        value={catForm.tagline}
                        onChange={(e) => setCatForm({ ...catForm, tagline: e.target.value })}
                        placeholder="Short description shown on category page"
                        className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                        Subcategories (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={catForm.subcategories}
                        onChange={(e) => setCatForm({ ...catForm, subcategories: e.target.value })}
                        placeholder="e.g. Cloud Migration, FinOps, Custom SaaS"
                        className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                          Audience
                        </label>
                        <select
                          value={catForm.audience}
                          onChange={(e) =>
                            setCatForm({
                              ...catForm,
                              audience: e.target.value as "B2B" | "B2C" | "B2B & B2C",
                            })
                          }
                          className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2.5 py-2 text-[13px] text-[var(--uc-color-1)]"
                        >
                          <option value="B2B & B2C">B2B & B2C</option>
                          <option value="B2B">B2B</option>
                          <option value="B2C">B2C</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                          Type
                        </label>
                        <select
                          value={catForm.kind}
                          onChange={(e) =>
                            setCatForm({
                              ...catForm,
                              kind: e.target.value as "SECTION" | "SECTOR",
                            })
                          }
                          className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2.5 py-2 text-[13px] text-[var(--uc-color-1)]"
                        >
                          <option value="SECTOR">Sector</option>
                          <option value="SECTION">Section</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                          Sort Order
                        </label>
                        <input
                          type="number"
                          value={catForm.sortOrder}
                          onChange={(e) =>
                            setCatForm({ ...catForm, sortOrder: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2.5 py-2 text-[13px] text-[var(--uc-color-1)]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                        Target Link (optional, defaults to /sectors/slug)
                      </label>
                      <input
                        type="text"
                        value={catForm.href}
                        onChange={(e) => setCatForm({ ...catForm, href: e.target.value })}
                        placeholder="/sectors/your-slug"
                        className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                        Category Icon / Image (Upload or paste URL)
                      </label>
                      <div className="mt-1 flex items-center gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-1">
                          {catForm.imageUrl ? (
                            <img
                              src={catForm.imageUrl}
                              alt="Category preview"
                              className="h-12 w-12 object-contain"
                            />
                          ) : (
                            <span className="text-[11px] text-[var(--uc-color-4)]">No img</span>
                          )}
                        </div>
                        <div className="flex-1 space-y-1.5">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleCategoryImageUpload}
                            className="block w-full text-[12px] text-[var(--uc-color-2)] file:mr-2 file:rounded-[4px] file:border file:border-[var(--uc-color-6)] file:bg-[var(--uc-color-8)] file:px-2.5 file:py-1 file:text-[12px] file:font-semibold file:text-[var(--uc-color-1)]"
                          />
                          <input
                            type="text"
                            value={catForm.imageUrl}
                            onChange={(e) => setCatForm({ ...catForm, imageUrl: e.target.value })}
                            placeholder="/categories/...jpg or https://..."
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2.5 py-1.5 text-[12px] text-[var(--uc-color-1)]"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                        Hero Section Image (16:9 banner for module/sector page)
                      </label>
                      <div className="mt-1 flex items-center gap-3">
                        <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)]">
                          {catForm.heroImageUrl ? (
                            <img
                              src={catForm.heroImageUrl}
                              alt="Hero preview"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-[11px] text-[var(--uc-color-4)]">Default</span>
                          )}
                        </div>
                        <div className="flex-1 space-y-1.5">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleHeroImageUpload}
                            className="block w-full text-[12px] text-[var(--uc-color-2)] file:mr-2 file:rounded-[4px] file:border file:border-[var(--uc-color-6)] file:bg-[var(--uc-color-8)] file:px-2.5 file:py-1 file:text-[12px] file:font-semibold file:text-[var(--uc-color-1)]"
                          />
                          <input
                            type="text"
                            value={catForm.heroImageUrl}
                            onChange={(e) => setCatForm({ ...catForm, heroImageUrl: e.target.value })}
                            placeholder="/cards/...jpg or https://... (leave blank for default)"
                            className="w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2.5 py-1.5 text-[12px] text-[var(--uc-color-1)]"
                          />
                        </div>
                      </div>
                    </div>

                    {catMsg && (
                      <div className="rounded-[4px] border border-[var(--uc-color-5)] bg-[var(--uc-color-8)] px-3 py-2 text-[13px] font-semibold text-[var(--jd-bg-green)]">
                        {catMsg}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={catSaving}
                      className="w-full rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2.5 text-[14px] font-semibold text-[var(--uc-color-8)] disabled:opacity-50"
                    >
                      {catSaving
                        ? "Saving..."
                        : catForm.id
                          ? "Update Category"
                          : "Create Category"}
                    </button>
                  </form>

                  {/* Category List */}
                  <div className="space-y-3 lg:col-span-7">
                    {/* Free OpenStreetMap Directory Importer */}
                    <form
                      onSubmit={handleOsmImport}
                      className="rounded-[8px] border border-[var(--jdh-accent-blue)]/30 bg-[var(--jdh-surface-blue)]/60 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-[14px] font-bold text-[var(--jdh-text-primary)]">
                            Import Free Local Directory (OpenStreetMap)
                          </h3>
                          <p className="text-[11px] text-[var(--jdh-text-secondary)]">
                            Populate Fintech, Healthcare, Cafe, Automobile, Real Estate &amp; more at ₹0 cost.
                          </p>
                        </div>
                        <span className="rounded-full bg-[var(--uc-color-8)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--jdh-accent-blue-dark)]">
                          Free Overpass API
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
                        <select
                          value={osmCategory}
                          onChange={(e) => setOsmCategory(e.target.value)}
                          className="rounded-[6px] border border-[var(--uc-color-6)] bg-white px-2.5 py-2 text-[12px]"
                        >
                          <option value="fintech">Fintech</option>
                          <option value="healthcare">Healthcare</option>
                          <option value="cafe">Cafe &amp; Workspaces</option>
                          <option value="automobile">Automobile</option>
                          <option value="real-estate">Real Estate</option>
                          <option value="home-office-improvement">Home &amp; Office</option>
                          <option value="it-software">IT &amp; Software</option>
                          <option value="marketing-revops">Marketing &amp; RevOps</option>
                          <option value="insurance">Insurance</option>
                        </select>
                        <input
                          type="text"
                          value={osmCity}
                          onChange={(e) => setOsmCity(e.target.value)}
                          placeholder="City (e.g. Mumbai)"
                          className="rounded-[6px] border border-[var(--uc-color-6)] bg-white px-2.5 py-2 text-[12px]"
                        />
                        <select
                          value={osmMarket}
                          onChange={(e) => setOsmMarket(e.target.value)}
                          className="rounded-[6px] border border-[var(--uc-color-6)] bg-white px-2.5 py-2 text-[12px]"
                        >
                          <option value="IN">India (IN)</option>
                          <option value="US">United States (US)</option>
                        </select>
                        <button
                          type="submit"
                          disabled={osmBusy}
                          className="rounded-[6px] bg-[var(--jdh-accent-blue)] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)] disabled:opacity-60"
                        >
                          {osmBusy ? "Importing..." : "Import Now"}
                        </button>
                      </div>
                      {osmMsg && (
                        <p className="mt-2 text-[12px] font-semibold text-[var(--jdh-accent-blue-dark)]">
                          {osmMsg}
                        </p>
                      )}
                    </form>

                    <h3 className="text-[16px] font-bold text-[var(--uc-color-1)]">
                      All Categories & Sections ({categories.length})
                    </h3>
                    <div className="divide-y divide-[var(--uc-color-7)] rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)]">
                      {categories.map((cat) => (
                        <div
                          key={cat.id}
                          className="flex items-center justify-between gap-3 p-3.5 hover:bg-[var(--jd-bg-light-blues)]/50"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-1">
                              <img
                                src={cat.imageUrl}
                                alt={cat.name}
                                className="h-10 w-10 object-contain"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[14px] font-bold text-[var(--uc-color-1)]">
                                  {cat.name}
                                </span>
                                <span className="rounded-[200px] bg-[var(--jd-bg-progress-track)] px-2 py-0.5 text-[10px] font-semibold text-[var(--jd-text-timer-countdown)]">
                                  {cat.kind}
                                </span>
                                <span className="text-[11px] text-[var(--uc-color-4)]">
                                  #{cat.sortOrder} · {cat.audience}
                                </span>
                              </div>
                              <p className="truncate text-[12px] text-[var(--uc-color-4)]">
                                {cat.href} · {cat.tagline || "No tagline"}
                              </p>
                              {cat.subcategories && (
                                <p className="truncate text-[11px] font-medium text-[var(--uc-color-3)]">
                                  Subcategories: {cat.subcategories}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCatMsg(null);
                                setCatForm({
                                  id: cat.id,
                                  name: cat.name,
                                  slug: cat.slug,
                                  tagline: cat.tagline,
                                  subcategories: cat.subcategories ?? "",
                                  audience:
                                    cat.audience === "B2B" || cat.audience === "B2C"
                                      ? cat.audience
                                      : "B2B & B2C",
                                  kind: cat.kind === "SECTION" ? "SECTION" : "SECTOR",
                                  href: cat.href,
                                  imageUrl: cat.imageUrl,
                                  heroImageUrl: cat.heroImageUrl ?? "",
                                  sortOrder: cat.sortOrder,
                                });
                              }}
                              className="rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-1 text-[12px] font-semibold text-[var(--uc-color-1)] hover:border-[var(--uc-color-3)]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCategory(cat.id, cat.name)}
                              className="rounded-[4px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-error)]"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === "CLAIMS" && (
                <div className="divide-y divide-[var(--uc-color-7)]">
                  {(data.businessClaims ?? []).length === 0 ? (
                    <div className="p-8 text-center text-[14px] text-[var(--uc-color-4)]">
                      No business ownership claims submitted yet.
                    </div>
                  ) : (
                    (data.businessClaims ?? []).map((claim) => (
                      <div
                        key={claim.id}
                        className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[16px] font-bold text-[var(--uc-color-1)]">
                              {claim.directory.name}
                            </span>
                            <span className="rounded-full bg-[var(--jdh-surface-blue)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--jdh-accent-blue-dark)]">
                              {claim.directory.city}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                claim.status === "APPROVED"
                                  ? "bg-[#EEFBF0] text-[var(--jdh-accent-green)]"
                                  : claim.status === "REJECTED"
                                    ? "bg-[#FEF2F2] text-[#DC2626]"
                                    : "bg-[#FFF7ED] text-[var(--jdh-accent-burnt)]"
                              }`}
                            >
                              {claim.status}
                            </span>
                          </div>
                          <p className="text-[13px] text-[var(--uc-color-2)]">
                            Claimant: <strong>{claim.claimant.name}</strong> ({claim.claimant.email}) · Role:{" "}
                            <strong>{claim.claimantRole}</strong>
                          </p>
                          <p className="text-[12px] text-[var(--uc-color-4)]">
                            Method: <strong>{claim.verificationMethod}</strong> · Proof:{" "}
                            <strong>{claim.proofDocType}</strong>
                            {claim.businessRegNumber ? ` · Reg/GST: ${claim.businessRegNumber}` : ""}
                            {claim.businessPhone ? ` · Phone: ${claim.businessPhone}` : ""}
                            {claim.businessEmail ? ` · Email: ${claim.businessEmail}` : ""}
                          </p>
                          {claim.proofDocUrl && (
                            <a
                              href={claim.proofDocUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-block text-[12px] font-semibold text-[var(--uc-color-3)] underline"
                            >
                              View Uploaded Business Proof Document →
                            </a>
                          )}
                        </div>
                        {claim.status === "PENDING" && (
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch("/api/admin", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    kind: "REVIEW_BUSINESS_CLAIM",
                                    id: claim.id,
                                    action: "APPROVE",
                                  }),
                                });
                                void loadAdmin();
                              }}
                              className="rounded-[8px] bg-[var(--jdh-accent-green)] px-3.5 py-2 text-[12px] font-semibold text-white hover:opacity-95"
                            >
                              Approve &amp; Hand Off Leads
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch("/api/admin", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    kind: "REVIEW_BUSINESS_CLAIM",
                                    id: claim.id,
                                    action: "REJECT",
                                    adminNote: "Ownership proof could not be verified.",
                                  }),
                                });
                                void loadAdmin();
                              }}
                              className="rounded-[8px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-3.5 py-2 text-[12px] font-semibold text-[var(--color-error)]"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === "OUTREACH" && <AdminOutreachPanel />}

              {tab === "SOCIAL" && (
                <form onSubmit={saveSocialLinks} className="max-w-xl space-y-4 p-6">
                  <div>
                    <h2 className="text-[18px] font-bold text-[var(--uc-color-1)]">
                      Footer Social Media Links
                    </h2>
                    <p className="mt-1 text-[13px] text-[var(--uc-color-4)]">
                      Add or update social media URLs displayed in the global site footer. Leave any field blank to hide that icon.
                    </p>
                  </div>

                  {[
                    { key: "facebookUrl", label: "Facebook URL", placeholder: "https://facebook.com/yourpage" },
                    { key: "instagramUrl", label: "Instagram URL", placeholder: "https://instagram.com/yourhandle" },
                    { key: "twitterUrl", label: "Twitter / X URL", placeholder: "https://x.com/yourhandle" },
                    { key: "linkedinUrl", label: "LinkedIn URL", placeholder: "https://linkedin.com/company/yourcompany" },
                    { key: "youtubeUrl", label: "YouTube URL", placeholder: "https://youtube.com/@yourchannel" },
                  ].map((field) => (
                    <div key={field.key}>
                      <label className="block text-[13px] font-semibold text-[var(--uc-color-1)]">
                        {field.label}
                      </label>
                      <input
                        type="url"
                        value={socialForm[field.key as keyof typeof socialForm]}
                        onChange={(e) =>
                          setSocialForm({ ...socialForm, [field.key]: e.target.value })
                        }
                        placeholder={field.placeholder}
                        className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                      />
                    </div>
                  ))}

                  {socialSavedMsg && (
                    <div className="rounded-[4px] border border-[var(--uc-color-5)] bg-[var(--jd-bg-light-blues)] px-3 py-2 text-[13px] font-semibold text-[var(--jd-bg-green)]">
                      {socialSavedMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={socialSaving}
                    className="rounded-[8px] bg-[var(--uc-color-3)] px-5 py-2.5 text-[14px] font-semibold text-[var(--uc-color-8)] disabled:opacity-50"
                  >
                    {socialSaving ? "Saving..." : "Save Footer Social Links"}
                  </button>
                </form>
              )}
            </div>
          </>
        )}
      </main>

      {/* Detail Inspector Modal */}
      {inspected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Record details inspector"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="font-uc max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 shadow-lg sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--uc-color-7)] pb-3">
              <h2 className="text-[18px] font-bold text-[var(--uc-color-1)]">
                {inspected.kind === "USER" && `User: ${inspected.item.name}`}
                {inspected.kind === "LISTING" && `Business: ${inspected.item.companyName}`}
                {inspected.kind === "ENQUIRY" && `Booking / Lead: ${inspected.item.senderName}`}
                {inspected.kind === "REGISTRATION" && `Ticket: ${inspected.item.ticketCode}`}
                {inspected.kind === "REFERRAL" && `Referral: ${inspected.item.title}`}
              </h2>
              <button
                type="button"
                onClick={() => setInspected(null)}
                aria-label="Close inspector"
                className="rounded-[4px] p-1 text-[var(--uc-color-4)] hover:bg-[var(--jd-bg-hover)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-[14px] text-[var(--uc-color-2)]">
              {inspected.kind === "USER" && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2 text-[13px]">
                    <p><strong>Email:</strong> {inspected.item.email}</p>
                    <p><strong>Phone:</strong> {inspected.item.phone ?? "—"}</p>
                    <p><strong>Company:</strong> {inspected.item.companyName ?? "—"}</p>
                    <p><strong>Role:</strong> {inspected.item.role} {inspected.item.isAdmin ? "(Admin)" : ""}</p>
                    <p><strong>Location:</strong> {inspected.item.city} ({inspected.item.market})</p>
                    <p><strong>Verification:</strong> {inspected.item.verificationStatus ?? "UNVERIFIED"}</p>
                  </div>
                  {inspected.item.address && (
                    <p className="text-[13px]"><strong>Address:</strong> {inspected.item.address}</p>
                  )}
                  {inspected.item.bio && (
                    <p className="text-[13px]"><strong>Bio:</strong> {inspected.item.bio}</p>
                  )}

                  {/* Uploaded Verification Document Review */}
                  <div className="mt-3 rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] p-3.5">
                    <p className="text-[12px] font-bold uppercase tracking-wide text-[var(--jd-text-timer-countdown)]">
                      Background Verification Review
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--uc-color-2)]">
                      Document Type: <strong>{inspected.item.verificationDocType ?? "Not uploaded"}</strong>
                    </p>
                    {inspected.item.verificationDocUrl ? (
                      <div className="mt-2 space-y-1.5">
                        <img
                          src={inspected.item.verificationDocUrl}
                          alt="User verification document"
                          className="max-h-40 rounded-[6px] border border-[var(--uc-color-6)] bg-white object-contain"
                        />
                        <a
                          href={inspected.item.verificationDocUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block text-[12px] font-semibold text-[var(--uc-color-3)] underline"
                        >
                          Open full document in new tab
                        </a>
                      </div>
                    ) : (
                      <p className="mt-1 text-[12px] text-[var(--uc-color-4)]">
                        No verification document uploaded yet.
                      </p>
                    )}

                    <input
                      type="text"
                      value={verifyNote}
                      onChange={(e) => setVerifyNote(e.target.value)}
                      placeholder="Optional admin verification / rejection note..."
                      className="mt-3 w-full rounded-[6px] border border-[var(--uc-color-6)] bg-white px-3 py-1.5 text-[12px] text-[var(--uc-color-1)]"
                    />

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={() => void verifyUserAccount(inspected.item.id, "VERIFIED")}
                        className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--jd-bg-green)] px-3.5 py-1.5 text-[12px] font-bold text-white hover:opacity-95 disabled:opacity-50"
                      >
                        <BadgeCheck className="h-3.5 w-3.5" />
                        <span>{verifying ? "Saving..." : "Approve & Verify Account"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={() => void verifyUserAccount(inspected.item.id, "REJECTED")}
                        className="rounded-[6px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-3 py-1.5 text-[12px] font-bold text-[var(--color-error)] hover:opacity-90 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {inspected.kind === "LISTING" && (
                <>
                  <p><strong>Service:</strong> {inspected.item.title}</p>
                  <p><strong>Segment / Audience:</strong> {inspected.item.segment} · {inspected.item.audience}</p>
                  <p><strong>Location:</strong> {inspected.item.city} ({inspected.item.market})</p>
                  <p><strong>Price Range:</strong> {inspected.item.priceRange}</p>
                  <p><strong>Phone:</strong> {inspected.item.contactPhone ?? "—"}</p>
                  <p><strong>Email:</strong> {inspected.item.contactEmail ?? inspected.item.owner.email}</p>
                  <p><strong>Website:</strong> {inspected.item.website ?? "—"}</p>
                  <p><strong>Keywords:</strong> {inspected.item.keywords}</p>
                  <p><strong>Description:</strong> {inspected.item.description}</p>
                </>
              )}

              {inspected.kind === "ENQUIRY" && (
                <>
                  <p><strong>Type:</strong> {inspected.item.enquiryType}</p>
                  {inspected.item.preferredDate && (
                    <p><strong>Preferred Date:</strong> {inspected.item.preferredDate}</p>
                  )}
                  <p><strong>Customer:</strong> {inspected.item.senderName} ({inspected.item.senderEmail})</p>
                  <p><strong>Phone:</strong> {inspected.item.senderPhone ?? "—"}</p>
                  <p><strong>Business:</strong> {inspected.item.listing.companyName} — {inspected.item.listing.title}</p>
                  <p><strong>Budget:</strong> {inspected.item.budget ?? "—"}</p>
                  <p><strong>Status:</strong> {inspected.item.status}</p>
                  <p><strong>Requirement:</strong> {inspected.item.requirement}</p>
                </>
              )}

              {inspected.kind === "REGISTRATION" && (
                <>
                  <p><strong>Ticket Code:</strong> {inspected.item.ticketCode}</p>
                  <p><strong>Attendee:</strong> {inspected.item.attendeeName} ({inspected.item.attendeeEmail})</p>
                  <p><strong>Event:</strong> {inspected.item.event.title}</p>
                  <p><strong>Mode & City:</strong> {inspected.item.event.mode} · {inspected.item.event.city}</p>
                  <p><strong>Price & Payment:</strong> {inspected.item.event.ticketPrice === 0 ? "Free" : `${inspected.item.event.currency} ${inspected.item.event.ticketPrice}`} ({inspected.item.paymentStatus})</p>
                </>
              )}

              {inspected.kind === "REFERRAL" && (
                <>
                  <p><strong>Segment & City:</strong> {inspected.item.segment} · {inspected.item.city} ({inspected.item.market})</p>
                  <p><strong>Reward:</strong> {inspected.item.rewardValue} ({inspected.item.rewardType})</p>
                  <p><strong>Status:</strong> {inspected.item.status}</p>
                  <p><strong>Requirement:</strong> {inspected.item.requirement}</p>
                  {inspected.item.hops.length > 0 && (
                    <div className="mt-2 border-l-2 border-[var(--uc-color-5)] pl-3 text-[13px]">
                      {inspected.item.hops.map((h, i) => (
                        <p key={h.id}>
                          Hop {i + 1}: {h.toName} ({h.toEmail}) {h.note ? `— "${h.note}"` : ""}
                        </p>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setInspected(null)}
              className="mt-5 w-full rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2 text-[14px] font-semibold text-[var(--uc-color-8)]"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(loggedInUser) => setUser(loggedInUser)}
      />
    </div>
  );
}
