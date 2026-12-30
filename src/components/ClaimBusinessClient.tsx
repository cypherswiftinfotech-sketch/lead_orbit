"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  Globe,
  Inbox,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import type { DirectoryBusinessItem, UserProfile } from "@/types/domain";
import { AuthModal } from "./AuthModal";

interface ClaimBusinessClientProps {
  directory: DirectoryBusinessItem;
  waitingLeadsCount: number;
  initialUser: UserProfile | null;
}

export function ClaimBusinessClient({
  directory,
  waitingLeadsCount,
  initialUser,
}: ClaimBusinessClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [authOpen, setAuthOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [claimResult, setClaimResult] = useState<{
    isUserVerified: boolean;
    handedOffCount: number;
    claimStatus: string;
  } | null>(
    directory.claimStatus === "CLAIMED"
      ? {
          isUserVerified: true,
          handedOffCount: 0,
          claimStatus: "CLAIMED",
        }
      : null
  );

  async function handleClaim() {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setClaiming(true);
    setError(null);
    try {
      const res = await fetch(`/api/directory/claim/${directory.id}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not complete business claim.");
        return;
      }
      setClaimResult({
        isUserVerified: Boolean(data.isUserVerified),
        handedOffCount: Number(data.handedOffCount ?? 0),
        claimStatus: data.directory?.claimStatus ?? "PENDING_CLAIM",
      });
    } catch {
      setError("Network error while claiming business.");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--jdh-bg-page)]">
      <header className="sticky top-0 z-30 border-b border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--jdh-border-light)] px-3 py-1.5 text-[13px] font-semibold text-[var(--jdh-text-primary)] hover:bg-[var(--jdh-surface-muted)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Explore</span>
          </Link>
          <span className="rounded-full bg-[var(--jdh-surface-blue)] px-3 py-1 text-[11px] font-bold text-[var(--jdh-accent-blue-dark)]">
            Business Claim &amp; Lead Handoff
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-[12px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-6 shadow-sm lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-[4px] bg-[var(--jdh-surface-muted)] px-2.5 py-1 text-[11px] font-bold text-[var(--jdh-text-secondary)]">
                {directory.subCategory || directory.categorySlug}
              </span>
              <span className="rounded-[4px] bg-[var(--jdh-surface-blue)] px-2.5 py-1 text-[11px] font-bold text-[var(--jdh-accent-blue-dark)]">
                Source: {directory.source}
              </span>
              <span
                className={`rounded-[4px] px-2.5 py-1 text-[11px] font-bold ${
                  directory.claimStatus === "CLAIMED"
                    ? "bg-[#EEFBF0] text-[var(--jdh-accent-green)]"
                    : "bg-[#FFF7ED] text-[var(--jdh-accent-burnt)]"
                }`}
              >
                {directory.claimStatus}
              </span>
            </div>

            <h1 className="mt-3 text-[24px] font-bold text-[var(--jdh-text-primary)]">
              {directory.name}
            </h1>

            <div className="mt-4 space-y-2.5 text-[14px] text-[var(--jdh-text-secondary)]">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jdh-accent-blue)]" />
                <span>
                  {directory.address ||
                    [directory.area, directory.city, directory.market]
                      .filter(Boolean)
                      .join(", ")}
                </span>
              </p>
              {directory.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--jdh-accent-green)]" />
                  <span>{directory.phone}</span>
                </p>
              )}
              {directory.website && (
                <p className="flex items-center gap-2">
                  <Globe className="h-4 w-4 shrink-0 text-[var(--uc-color-3)]" />
                  <a
                    href={directory.website}
                    target="_blank"
                    rel="noreferrer"
                    className="truncate text-[var(--jdh-accent-blue-dark)] underline"
                  >
                    {directory.website}
                  </a>
                </p>
              )}
              {directory.openingHours && (
                <p className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-[var(--jdh-text-muted)]" />
                  <span>{directory.openingHours}</span>
                </p>
              )}
            </div>

            {waitingLeadsCount > 0 && (
              <div className="mt-5 flex items-start gap-3 rounded-[10px] border border-[var(--uc-color-3)]/30 bg-[#F5F1FF] p-4">
                <Inbox className="mt-0.5 h-5 w-5 shrink-0 text-[var(--uc-color-3)]" />
                <div>
                  <p className="text-[14px] font-bold text-[var(--uc-color-1)]">
                    {waitingLeadsCount} customer{" "}
                    {waitingLeadsCount === 1 ? "enquiry is" : "enquiries are"} waiting!
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--uc-color-4)]">
                    Claim this profile and complete KYC verification to unlock and reply to{" "}
                    {waitingLeadsCount === 1 ? "this lead" : "these leads"} in your
                    Provider Dashboard.
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-[12px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-6 shadow-sm lg:col-span-5">
            <div className="flex items-center gap-2 text-[var(--uc-color-3)]">
              <Building2 className="h-5 w-5" />
              <h2 className="text-[17px] font-bold text-[var(--jdh-text-primary)]">
                Own this business?
              </h2>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--jdh-text-secondary)]">
              Claiming connects this listing to your Lead Orbit Provider account so
              customers can book appointments, track statuses, and receive quotes directly
              inside Lead Orbit.
            </p>

            {error && (
              <div className="mt-4 rounded-[8px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error)]">
                {error}
              </div>
            )}

            {claimResult ? (
              <div className="mt-5 space-y-4 rounded-[10px] border border-[var(--jdh-accent-green)]/40 bg-[#EEFBF0] p-4">
                <div className="flex items-center gap-2 font-bold text-[var(--jdh-accent-green)]">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>
                    {claimResult.isUserVerified
                      ? "Business Claimed & Live!"
                      : "Claim Submitted — KYC Pending"}
                  </span>
                </div>
                <p className="text-[13px] text-[var(--jdh-text-primary)]">
                  {claimResult.isUserVerified
                    ? `Your service listing is live and ${claimResult.handedOffCount} waiting lead(s) were moved to your Provider Dashboard.`
                    : "Your pre-filled listing has been created. Upload your KYC verification document in Profile & Verification so Admin can verify your account and unlock any waiting leads."}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      claimResult.isUserVerified
                        ? "/dashboard"
                        : "/dashboard?tab=PROFILE"
                    )
                  }
                  className="w-full rounded-[8px] bg-[var(--uc-color-3)] py-2.5 text-[13px] font-semibold text-white hover:opacity-95"
                >
                  {claimResult.isUserVerified
                    ? "Open Provider Dashboard →"
                    : "Complete KYC Verification →"}
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <div className="rounded-[8px] bg-[var(--jdh-surface-muted)] p-3 text-[12px] text-[var(--jdh-text-secondary)]">
                  <p className="flex items-center gap-1.5 font-semibold text-[var(--jdh-text-primary)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--jdh-accent-green)]" />
                    <span>Pre-filled from {directory.source}</span>
                  </p>
                  <p className="mt-1">
                    Name, city, address, phone, and website are automatically imported into
                    your Lead Orbit listing.
                  </p>
                </div>

                {user ? (
                  <button
                    type="button"
                    disabled={claiming}
                    onClick={() => void handleClaim()}
                    className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--uc-color-3)] py-3 text-[14px] font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                  >
                    <BadgeCheck className="h-4 w-4" />
                    <span>
                      {claiming ? "Claiming business..." : "Claim & Connect Business"}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="w-full rounded-[8px] bg-[var(--jdh-accent-blue)] py-3 text-[14px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)]"
                  >
                    Sign In / Register to Claim
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <AuthModal
        open={authOpen}
        defaultRole="PROVIDER"
        subtitle={`Sign in or create a Provider account to claim ${directory.name}.`}
        onClose={() => setAuthOpen(false)}
        onSuccess={(loggedIn) => {
          setUser(loggedIn);
          setAuthOpen(false);
        }}
      />
    </div>
  );
}
