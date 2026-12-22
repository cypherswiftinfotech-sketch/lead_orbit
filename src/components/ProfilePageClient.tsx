"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Briefcase, Building2 } from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { AuthModal } from "./AuthModal";
import { UserProfileMenu } from "./UserProfileMenu";
import { SeekerProfileHub, type SeekerHubData } from "./SeekerProfileHub";

export function ProfilePageClient({
  initialUser,
}: {
  initialUser: UserProfile | null;
}) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [data, setData] = useState<SeekerHubData | null>(null);
  const [loading, setLoading] = useState(Boolean(initialUser));
  const [error, setError] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const [reviewingListingId, setReviewingListingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);

  const loadProfileData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error ?? "Could not load your profile.");
        return;
      }
      setData(json);
    } catch {
      setError("Could not load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void loadProfileData();
    } else {
      setLoading(false);
    }
  }, [user, loadProfileData]);

  async function submitReview(listingId: string) {
    setReviewSaving(true);
    setError(null);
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
        setError(json.error ?? "Could not submit review.");
        return;
      }
      setReviewingListingId(null);
      setReviewComment("");
      setReviewRating(5);
      void loadProfileData();
    } finally {
      setReviewSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setData(null);
  }

  const isProvider = user && user.role !== "SEEKER";

  return (
    <div className="min-h-screen bg-[var(--jdh-bg-page)] pb-16">
      <header className="font-jd sticky top-0 z-30 border-b border-[var(--uc-color-7)] bg-[var(--uc-color-8)] shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/explore"
              className="flex items-center gap-1.5 rounded-[6px] border border-[var(--uc-color-6)] px-3 py-1.5 text-[13px] font-semibold text-[var(--jd-color-414e5a)] hover:bg-[var(--jd-bg-hover)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Explore</span>
            </Link>
            <h1 className="text-[18px] font-bold text-[var(--uc-color-1)]">
              My Profile
            </h1>
            {user && (
              <span
                className={`rounded-[200px] px-2.5 py-0.5 text-[11px] font-bold text-white ${
                  isProvider ? "bg-[var(--uc-color-3)]" : "bg-[var(--jd-bg-dc-primary)]"
                }`}
              >
                {isProvider ? "Service Provider" : "Service Seeker"}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isProvider && (
              <>
                <Link
                  href="/dashboard"
                  className="hidden items-center gap-1.5 rounded-[6px] border border-[var(--uc-color-5)] bg-[#F7F4FF] px-3 py-1.5 text-[12px] font-semibold text-[var(--uc-color-3)] hover:opacity-90 sm:inline-flex"
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  <span>Provider Dashboard</span>
                </Link>
                <Link
                  href={`/provider/${user.slug || user.id}`}
                  className="hidden items-center gap-1.5 rounded-[6px] border border-[var(--uc-color-6)] bg-white px-3 py-1.5 text-[12px] font-semibold text-[var(--uc-color-1)] hover:bg-[var(--uc-color-7)] md:inline-flex"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Public Business Page</span>
                </Link>
              </>
            )}
            {user ? (
              <UserProfileMenu user={user} onLogout={handleLogout} />
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-[6px] bg-[var(--uc-color-3)] px-4 py-1.5 text-[13px] font-semibold text-white"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!user ? (
          <div className="mx-auto max-w-lg rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-8 text-center shadow-xs">
            <h2 className="text-[20px] font-bold text-[var(--uc-color-1)]">
              Sign in to view your Profile House
            </h2>
            <p className="mt-2 text-[14px] text-[var(--uc-color-4)]">
              Access your upcoming plans, bookings, saved services, favorite businesses, verified ratings, and transaction history in one place.
            </p>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="mt-5 rounded-[8px] bg-[var(--uc-color-3)] px-6 py-2.5 text-[14px] font-semibold text-white"
            >
              Sign in or create account
            </button>
          </div>
        ) : loading ? (
          <div className="space-y-4">
            <div className="h-28 animate-pulse rounded-[12px] bg-[var(--jd-bg-shimmer-highlight)]" />
            <div className="h-80 animate-pulse rounded-[12px] bg-[var(--jd-bg-shimmer-highlight)]" />
          </div>
        ) : error || !data ? (
          <div className="rounded-[10px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-6 text-center">
            <p className="text-[14px] font-semibold text-[var(--color-error)]">
              {error ?? "Could not load profile data."}
            </p>
            <button
              type="button"
              onClick={() => void loadProfileData()}
              className="mt-3 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2 text-[13px] font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : (
          <SeekerProfileHub
            user={user}
            data={data}
            onUserUpdated={(updated) => setUser(updated)}
            onRefresh={() => void loadProfileData()}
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
        )}
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(u) => {
          setUser(u);
          setAuthOpen(false);
        }}
      />
    </div>
  );
}
