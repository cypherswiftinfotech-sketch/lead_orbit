"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Calendar,
  Eye,
  GitBranch,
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

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  companyName: string | null;
  role: string;
  isAdmin: boolean;
  market: string;
  city: string;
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
}

type AdminTab =
  | "USERS"
  | "LISTINGS"
  | "BOOKINGS"
  | "TRANSACTIONS"
  | "RESELLING"
  | "REFERRALS"
  | "EMAILS"
  | "SOCIAL";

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
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(Boolean(initialUser?.isAdmin));
  const [error, setError] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [inspected, setInspected] = useState<InspectedItem>(null);
  const [socialForm, setSocialForm] = useState({
    facebookUrl: "",
    instagramUrl: "",
    twitterUrl: "",
    linkedinUrl: "",
    youtubeUrl: "",
  });
  const [socialSaving, setSocialSaving] = useState(false);
  const [socialSavedMsg, setSocialSavedMsg] = useState<string | null>(null);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, socialRes] = await Promise.all([
        fetch("/api/admin"),
        fetch("/api/settings/social"),
      ]);
      if (res.status === 401 || res.status === 403) {
        const json = await res.json();
        setError(json.error ?? "Admin access required.");
        setData(null);
        return;
      }
      if (!res.ok) throw new Error("Failed to load admin data.");
      const json = (await res.json()) as AdminPayload;
      setData(json);
      if (socialRes.ok) {
        const sJson = await socialRes.json();
        if (sJson?.settings) {
          setSocialForm({
            facebookUrl: sJson.settings.facebookUrl ?? "",
            instagramUrl: sJson.settings.instagramUrl ?? "",
            twitterUrl: sJson.settings.twitterUrl ?? "",
            linkedinUrl: sJson.settings.linkedinUrl ?? "",
            youtubeUrl: sJson.settings.youtubeUrl ?? "",
          });
        }
      }
    } catch {
      setError("Could not load admin panel data.");
    } finally {
      setLoading(false);
    }
  }, []);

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
    <div className="min-h-screen bg-[var(--uc-color-8)]">
      <header className="font-jd border-b border-[var(--uc-color-7)] bg-[var(--uc-color-8)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-[5px] border border-[var(--uc-color-6)] px-3 py-1.5 text-[13px] font-semibold text-[var(--jd-color-414e5a)] hover:bg-[var(--jd-bg-hover)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to platform</span>
            </Link>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--uc-color-3)]" />
              <h1 className="text-[18px] font-bold text-[var(--jd-text-timer-countdown)]">
                Lead Orbit Admin Panel
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-[5px] border border-[var(--uc-color-6)] px-3 py-1.5 text-[13px] font-semibold text-[var(--jd-color-414e5a)] hover:bg-[var(--jd-bg-hover)]"
            >
              My Dashboard
            </Link>
            {user ? (
              <span className="text-[13px] font-semibold text-[var(--jd-color-414e5a)]">
                {user.name} {user.isAdmin ? "(Admin)" : "(Not Admin)"}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-[5px] bg-[var(--jd-bg-dc-primary)] px-4 py-1.5 text-[14px] font-semibold text-[var(--uc-color-8)]"
              >
                Sign in as Admin
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="font-uc mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!user || !user.isAdmin ? (
          <div className="mx-auto max-w-lg rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] p-8 text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-[var(--uc-color-3)]" />
            <h2 className="mt-3 text-[20px] font-bold text-[var(--uc-color-1)]">
              Admin sign-in required
            </h2>
            <p className="mt-2 text-[14px] text-[var(--uc-color-4)]">
              {user && !user.isAdmin
                ? `Signed in as ${user.email}, which does not have admin privileges. Sign in with the Admin demo account (admin@leadorbit.in) to inspect all users, businesses, bookings, and transactions.`
                : "Sign in with an admin account to inspect all users, listed businesses, bookings, ticket transactions, resale offers, and referrals."}
            </p>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="mt-5 rounded-[8px] bg-[var(--uc-color-3)] px-6 py-2.5 text-[14px] font-semibold text-[var(--uc-color-8)]"
            >
              Sign in as Admin
            </button>
          </div>
        ) : loading || !data ? (
          <div className="h-64 animate-pulse rounded-[8px] bg-[var(--jd-bg-shimmer-highlight)]" />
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

            {/* KPI Overview */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: "Users", value: data.users.length, icon: Users },
                { label: "Businesses & Services", value: data.listings.length, icon: Briefcase },
                { label: "Bookings & Leads", value: data.enquiries.length, icon: Calendar },
                {
                  label: "Ticket & Resale Txns",
                  value: data.registrations.length + data.resaleEnquiries.length,
                  icon: Receipt,
                },
                { label: "Tracked Referrals", value: data.referrals.length, icon: GitBranch },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] p-4"
                  >
                    <div className="flex items-center justify-between text-[var(--uc-color-4)]">
                      <span className="text-[12px] font-semibold">{stat.label}</span>
                      <Icon className="h-4 w-4 text-[var(--uc-color-3)]" />
                    </div>
                    <p className="mt-2 text-[28px] font-bold leading-[32px] text-[var(--uc-color-1)]">
                      {stat.value}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Tabs + Search Filter */}
            <div className="mt-6 flex flex-col justify-between gap-4 border-b border-[var(--uc-color-7)] pb-4 md:flex-row md:items-center">
              <div role="tablist" className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "USERS", label: `Users (${data.users.length})` },
                    { id: "LISTINGS", label: `Businesses & Services (${data.listings.length})` },
                    { id: "BOOKINGS", label: `Bookings & Leads (${data.enquiries.length})` },
                    {
                      id: "TRANSACTIONS",
                      label: `Events & Tickets (${data.registrations.length})`,
                    },
                    { id: "RESELLING", label: `Reselling (${data.resales.length})` },
                    { id: "REFERRALS", label: `Referrals (${data.referrals.length})` },
                    { id: "EMAILS", label: `Email Logs (${data.notifications?.length ?? 0})` },
                    { id: "SOCIAL", label: "Footer & Social Links" },
                  ] as { id: AdminTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`rounded-[200px] px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                      tab === t.id
                        ? "bg-[var(--uc-color-3)] text-[var(--uc-color-8)]"
                        : "border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] text-[var(--uc-color-2)] hover:bg-[var(--jd-bg-hover)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-1.5 md:w-64">
                <Search className="h-4 w-4 text-[var(--uc-color-4)]" />
                <input
                  type="text"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filter records..."
                  className="w-full text-[13px] text-[var(--uc-color-1)] focus:outline-none"
                />
              </div>
            </div>

            {/* Tab Tables */}
            <div className="mt-6 overflow-x-auto rounded-[8px] border border-[var(--uc-color-6)]">
              {tab === "USERS" && (
                <table className="w-full text-left text-[13px]">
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
                            <span className="rounded-[4px] bg-[var(--jd-bg-progress-track)] px-2 py-0.5 text-[11px] font-semibold text-[var(--jd-text-timer-countdown)]">
                              {u.role}
                            </span>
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
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-[var(--jd-bg-light-blues)] text-[12px] font-semibold text-[var(--uc-color-2)]">
                    <tr>
                      <th className="px-4 py-3">Business & Service</th>
                      <th className="px-4 py-3">Segment / Audience</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">Verified</th>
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
                              {l.companyName} · {l._count.enquiries} enquiries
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
                <table className="w-full text-left text-[13px]">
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
                            <select
                              aria-label={`Status for ${e.senderName}`}
                              value={e.status}
                              onChange={(ev) =>
                                void updateStatus("ENQUIRY_STATUS", e.id, ev.target.value)
                              }
                              className="rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2 py-1 text-[12px] font-semibold"
                            >
                              <option value="NEW">NEW</option>
                              <option value="CONTACTED">CONTACTED</option>
                              <option value="QUALIFIED">QUALIFIED</option>
                              <option value="CLOSED_WON">CLOSED WON</option>
                              <option value="CLOSED_LOST">CLOSED LOST</option>
                            </select>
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
                <table className="w-full text-left text-[13px]">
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
                <table className="w-full text-left text-[13px]">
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
                <table className="w-full text-left text-[13px]">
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
                            <select
                              aria-label={`Referral status for ${r.title}`}
                              value={r.status}
                              onChange={(ev) =>
                                void updateStatus("REFERRAL_STATUS", r.id, ev.target.value)
                              }
                              className="rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2 py-1 text-[12px] font-semibold"
                            >
                              <option value="OPEN">OPEN</option>
                              <option value="PASSED_ON">PASSED ON</option>
                              <option value="ACCEPTED">ACCEPTED</option>
                              <option value="WORKED_OUT">WORKED OUT</option>
                              <option value="REWARDED">REWARDED</option>
                            </select>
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
                <table className="w-full text-left text-[13px]">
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
          <div className="font-uc w-full max-w-lg rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-6 shadow-lg">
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
                <>
                  <p><strong>Email:</strong> {inspected.item.email}</p>
                  <p><strong>Company:</strong> {inspected.item.companyName ?? "—"}</p>
                  <p><strong>Role:</strong> {inspected.item.role} {inspected.item.isAdmin ? "(Admin)" : ""}</p>
                  <p><strong>Market & City:</strong> {inspected.item.city} ({inspected.item.market})</p>
                  <p><strong>Listings:</strong> {inspected.item._count.listings}</p>
                  <p><strong>Enquiries sent:</strong> {inspected.item._count.sentEnquiries}</p>
                  <p><strong>Events organized / tickets:</strong> {inspected.item._count.organizedEvents} / {inspected.item._count.eventRegistrations}</p>
                  <p><strong>Resale offers:</strong> {inspected.item._count.resaleOffers}</p>
                  <p><strong>Referrals created / assigned:</strong> {inspected.item._count.createdReferrals} / {inspected.item._count.assignedReferrals}</p>
                </>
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
