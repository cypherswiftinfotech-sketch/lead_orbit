"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  FileCheck2,
  Globe,
  Inbox,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Upload,
  XCircle,
} from "lucide-react";
import type { DirectoryBusinessItem, UserProfile } from "@/types/domain";
import { AuthModal } from "./AuthModal";

interface ClaimRecord {
  id: string;
  claimantRole: string;
  verificationMethod: string;
  businessRegNumber: string | null;
  businessPhone: string | null;
  businessEmail: string | null;
  proofDocType: string;
  proofDocUrl: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

interface ClaimBusinessClientProps {
  directory: DirectoryBusinessItem;
  waitingLeadsCount: number;
  initialUser: UserProfile | null;
  initialClaim?: ClaimRecord | null;
  maskedEmail?: string | null;
}

const VERIFICATION_METHODS = [
  {
    id: "BUSINESS_DOCUMENT",
    label: "Business Registration",
    desc: "GST Certificate, Shop & Establishment License, Trade License, or Incorporation",
    icon: FileCheck2,
    defaultDocType: "GST Certificate / Shop & Establishment License",
  },
  {
    id: "STOREFRONT_PROOF",
    label: "Storefront / Utility Proof",
    desc: "Photo of shop signboard + commercial utility bill matching address",
    icon: Camera,
    defaultDocType: "Storefront Signboard Photo",
  },
  {
    id: "DOMAIN_EMAIL",
    label: "Official Domain Email",
    desc: "Verify using an email address on the business's official website domain",
    icon: Mail,
    defaultDocType: "Official Domain Email Verification",
  },
  {
    id: "PHONE_OTP_CALL",
    label: "Listed Phone Verification",
    desc: "Verification call to the business's registered public phone line",
    icon: Phone,
    defaultDocType: "Business Phone Verification Call",
  },
] as const;

export function ClaimBusinessClient({
  directory,
  waitingLeadsCount,
  initialUser,
  initialClaim = null,
  maskedEmail = null,
}: ClaimBusinessClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [authOpen, setAuthOpen] = useState(false);
  const [existingClaim, setExistingClaim] = useState<ClaimRecord | null>(
    initialClaim
  );

  const [claimantRole, setClaimantRole] = useState("Owner / Founder");
  const [verificationMethod, setVerificationMethod] =
    useState<string>("BUSINESS_DOCUMENT");
  const [proofDocType, setProofDocType] = useState(
    "GST Certificate / Shop & Establishment License"
  );
  const [businessRegNumber, setBusinessRegNumber] = useState("");
  const [businessPhone, setBusinessPhone] = useState(directory.phone ?? "");
  const [businessEmail, setBusinessEmail] = useState(directory.email ?? "");
  const [proofDocUrl, setProofDocUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<{
    handedOffCount: number;
  } | null>(null);
  const [showDocFallback, setShowDocFallback] = useState(!maskedEmail);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function handleSendOtp() {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setOtpSending(true);
    setOtpError(null);
    try {
      const res = await fetch(`/api/directory/claim/${directory.id}/otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SEND" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOtpError(json.error || "Could not send verification OTP.");
      } else {
        setOtpSentTo(json.maskedEmail || maskedEmail || "your business email");
      }
    } catch {
      setOtpError("Network error while sending OTP.");
    } finally {
      setOtpSending(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setOtpVerifying(true);
    setOtpError(null);
    try {
      const res = await fetch(`/api/directory/claim/${directory.id}/otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "VERIFY", code: otpCode.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOtpError(json.error || "Invalid OTP code.");
      } else {
        setOtpSuccess({ handedOffCount: Number(json.handedOffCount ?? 0) });
      }
    } catch {
      setOtpError("Network error while verifying OTP.");
    } finally {
      setOtpVerifying(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl, folder: "lead-orbit/business-claims" }),
      });
      const json = await res.json();
      if (!res.ok || !json.url) {
        setError(json.error || "Document upload failed.");
      } else {
        setProofDocUrl(json.url);
      }
    } catch {
      setError("Failed to upload verification document.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/directory/claim/${directory.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimantRole,
          verificationMethod,
          businessRegNumber: businessRegNumber.trim() || undefined,
          businessPhone: businessPhone.trim() || undefined,
          businessEmail: businessEmail.trim() || undefined,
          proofDocType,
          proofDocUrl: proofDocUrl.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit business verification claim.");
        return;
      }
      setExistingClaim(data.claim);
    } catch {
      setError("Network error while submitting claim.");
    } finally {
      setSubmitting(false);
    }
  }

  const requiresDocUpload =
    verificationMethod === "BUSINESS_DOCUMENT" ||
    verificationMethod === "STOREFRONT_PROOF";

  return (
    <div className="min-h-screen bg-[var(--jdh-bg-page)]">
      <header className="sticky top-0 z-30 border-b border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--jdh-border-light)] px-3 py-1.5 text-[13px] font-semibold text-[var(--jdh-text-primary)] hover:bg-[var(--jdh-surface-muted)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Explore</span>
          </Link>
          <span className="rounded-full bg-[var(--jdh-surface-blue)] px-3 py-1 text-[11px] font-bold text-[var(--jdh-accent-blue-dark)]">
            Business Ownership Verification
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Directory Business Card */}
          <section className="rounded-[12px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-6 shadow-sm lg:col-span-5">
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
                    Once your business ownership proof is approved by our verification
                    team, these leads unlock in your Provider Dashboard.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-5 rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-surface-muted)] p-4 text-[12px] text-[var(--jdh-text-secondary)]">
              <p className="flex items-center gap-1.5 font-bold text-[var(--jdh-text-primary)]">
                <ShieldCheck className="h-4 w-4 text-[var(--jdh-accent-green)]" />
                <span>Why Business Verification?</span>
              </p>
              <p className="mt-1 leading-relaxed">
                Personal ID alone does not prove business ownership. Submitting a
                business license, GST/EIN, storefront proof, or domain verification
                protects real business owners from unauthorized claims.
              </p>
            </div>
          </section>

          {/* Right: Business Verification Form or Status */}
          <section className="rounded-[12px] border border-[var(--jdh-border-light)] bg-[var(--jdh-bg-card)] p-6 shadow-sm lg:col-span-7">
            <div className="flex items-center gap-2 text-[var(--uc-color-3)]">
              <Building2 className="h-5 w-5" />
              <h2 className="text-[18px] font-bold text-[var(--jdh-text-primary)]">
                Verify Business Ownership
              </h2>
            </div>

            {!mounted ? (
              <div className="mt-5 h-64 animate-pulse rounded-[10px] bg-[var(--jdh-surface-muted)]" />
            ) : otpSuccess ? (
              <div className="mt-5 space-y-4 rounded-[10px] border border-[var(--jdh-accent-green)]/40 bg-[#EEFBF0] p-5">
                <div className="flex items-center gap-2 font-bold text-[var(--jdh-accent-green)]">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Verified &amp; Claimed Instantly via Email OTP!</span>
                </div>
                <p className="text-[13px] text-[var(--jdh-text-primary)]">
                  <strong>{directory.name}</strong> is now live on Lead Orbit, and{" "}
                  <strong>{otpSuccess.handedOffCount}</strong> waiting customer{" "}
                  {otpSuccess.handedOffCount === 1 ? "lead was" : "leads were"} added to
                  your Provider Dashboard.
                </p>
                <button
                  type="button"
                  onClick={() => router.push("/dashboard")}
                  className="w-full rounded-[8px] bg-[var(--uc-color-3)] py-2.5 text-[13px] font-semibold text-white"
                >
                  Open Provider Dashboard →
                </button>
              </div>
            ) : directory.claimStatus === "CLAIMED" ? (
              <div className="mt-5 rounded-[10px] border border-[var(--jdh-accent-green)]/40 bg-[#EEFBF0] p-5">
                <div className="flex items-center gap-2 font-bold text-[var(--jdh-accent-green)]">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>This business is already verified &amp; claimed</span>
                </div>
                <p className="mt-2 text-[13px] text-[var(--jdh-text-secondary)]">
                  Its verified owner manages this listing directly on Lead Orbit.
                </p>
                {existingClaim?.status === "APPROVED" && (
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard")}
                    className="mt-4 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2.5 text-[13px] font-semibold text-white"
                  >
                    Open Provider Dashboard →
                  </button>
                )}
              </div>
            ) : existingClaim && existingClaim.status === "PENDING" ? (
              <div className="mt-5 space-y-3 rounded-[10px] border border-[var(--jdh-accent-blue)]/30 bg-[var(--jdh-surface-blue)] p-5">
                <div className="flex items-center gap-2 font-bold text-[var(--jdh-accent-blue-dark)]">
                  <Clock className="h-5 w-5" />
                  <span>Business Verification Under Review</span>
                </div>
                <p className="text-[13px] text-[var(--jdh-text-primary)]">
                  Your ownership claim for <strong>{directory.name}</strong> has been
                  submitted using <strong>{existingClaim.proofDocType}</strong>. Our
                  Admin team reviews business proofs before activating your listing and
                  unlocking waiting leads.
                </p>
                {existingClaim.proofDocUrl && (
                  <a
                    href={existingClaim.proofDocUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-[12px] font-semibold text-[var(--uc-color-3)] underline"
                  >
                    View uploaded proof document →
                  </a>
                )}
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                {maskedEmail && (
                  <div className="rounded-[10px] border border-[var(--jdh-accent-blue)]/35 bg-[var(--jdh-surface-blue)]/65 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-[var(--jdh-accent-blue-dark)]" />
                        <h3 className="text-[15px] font-bold text-[var(--jdh-text-primary)]">
                          Instant Verification via Business Email OTP
                        </h3>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--jdh-accent-green)]">
                        Auto-Approved in 10s
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] text-[var(--jdh-text-secondary)]">
                      We will send a 6-digit verification code to the official email on
                      file: <strong>{maskedEmail}</strong>
                    </p>

                    {otpError && (
                      <div className="mt-3 rounded-[8px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-2.5 text-[12px] text-[var(--color-error)]">
                        {otpError}
                      </div>
                    )}

                    {!otpSentTo ? (
                      <div className="mt-3.5">
                        {user ? (
                          <button
                            type="button"
                            disabled={otpSending}
                            onClick={() => void handleSendOtp()}
                            className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--jdh-accent-blue)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)] disabled:opacity-60"
                          >
                            <Mail className="h-4 w-4" />
                            <span>
                              {otpSending
                                ? "Sending 6-Digit OTP..."
                                : `Send 6-Digit OTP to ${maskedEmail}`}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setAuthOpen(true)}
                            className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--jdh-accent-blue)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)]"
                          >
                            Sign In / Register to Receive OTP
                          </button>
                        )}
                      </div>
                    ) : (
                      <form onSubmit={handleVerifyOtp} className="mt-3.5 space-y-3">
                        <p className="text-[12px] font-semibold text-[var(--jdh-accent-green)]">
                          ✓ 6-digit OTP sent to {otpSentTo} (valid for 10 minutes)
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                            placeholder="Enter 6-digit OTP"
                            className="w-44 rounded-[8px] border border-[var(--jdh-border-light)] bg-white px-3 py-2 text-center text-[15px] font-bold tracking-[0.25em]"
                          />
                          <button
                            type="submit"
                            disabled={otpVerifying || otpCode.length !== 6}
                            className="rounded-[8px] bg-[var(--jdh-accent-green)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-95 disabled:opacity-60"
                          >
                            {otpVerifying ? "Verifying..." : "Verify & Claim Instantly →"}
                          </button>
                          <button
                            type="button"
                            disabled={otpSending}
                            onClick={() => void handleSendOtp()}
                            className="rounded-[8px] border border-[var(--jdh-border-light)] bg-white px-3 py-2 text-[12px] font-semibold text-[var(--jdh-text-secondary)]"
                          >
                            Resend
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="mt-4 border-t border-[var(--jdh-border-light)] pt-3">
                      <button
                        type="button"
                        onClick={() => setShowDocFallback((prev) => !prev)}
                        className="text-[12px] font-semibold text-[var(--uc-color-3)] hover:underline"
                      >
                        {showDocFallback
                          ? "Hide document verification fallback"
                          : "No access to this email? Verify with Business Documents (Admin Review) →"}
                      </button>
                    </div>
                  </div>
                )}

                {showDocFallback && (
                  <form onSubmit={handleSubmit} className="space-y-4">
                {existingClaim?.status === "REJECTED" && (
                  <div className="rounded-[8px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-3.5 text-[13px] text-[var(--color-error)]">
                    <p className="flex items-center gap-1.5 font-bold">
                      <XCircle className="h-4 w-4" />
                      <span>Previous claim was not approved</span>
                    </p>
                    {existingClaim.adminNote && (
                      <p className="mt-1 text-[12px]">
                        Admin Note: {existingClaim.adminNote}
                      </p>
                    )}
                  </div>
                )}

                {error && (
                  <div className="rounded-[8px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error)]">
                    {error}
                  </div>
                )}

                <div>
                  <label className="text-[12px] font-bold text-[var(--jdh-text-secondary)]">
                    1. Choose Business Verification Method *
                  </label>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                    {VERIFICATION_METHODS.map((m) => {
                      const Icon = m.icon;
                      const selected = verificationMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setVerificationMethod(m.id);
                            setProofDocType(m.defaultDocType);
                          }}
                          className={`flex items-start gap-2.5 rounded-[8px] border p-3 text-left transition-all ${
                            selected
                              ? "border-[var(--uc-color-3)] bg-[#F5F1FF] ring-1 ring-[var(--uc-color-3)]"
                              : "border-[var(--jdh-border-light)] bg-white hover:bg-[var(--jdh-surface-muted)]"
                          }`}
                        >
                          <Icon
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              selected
                                ? "text-[var(--uc-color-3)]"
                                : "text-[var(--jdh-text-muted)]"
                            }`}
                          />
                          <div>
                            <p className="text-[13px] font-bold text-[var(--jdh-text-primary)]">
                              {m.label}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-[var(--jdh-text-muted)]">
                              {m.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                      Your Role at Business *
                    </label>
                    <select
                      value={claimantRole}
                      onChange={(e) => setClaimantRole(e.target.value)}
                      className="mt-1 w-full rounded-[8px] border border-[var(--jdh-border-light)] bg-white px-3 py-2 text-[13px]"
                    >
                      <option value="Owner / Founder">Owner / Founder</option>
                      <option value="Partner / Director">Partner / Director</option>
                      <option value="Authorized Manager">Authorized Manager</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                      GSTIN / Trade License / EIN (Optional)
                    </label>
                    <input
                      type="text"
                      value={businessRegNumber}
                      onChange={(e) => setBusinessRegNumber(e.target.value)}
                      placeholder="e.g. 27AABCU9603R1ZM"
                      className="mt-1 w-full rounded-[8px] border border-[var(--jdh-border-light)] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                      Official Business Phone{" "}
                      {verificationMethod === "PHONE_OTP_CALL" ? "*" : ""}
                    </label>
                    <input
                      type="text"
                      required={verificationMethod === "PHONE_OTP_CALL"}
                      value={businessPhone}
                      onChange={(e) => setBusinessPhone(e.target.value)}
                      placeholder="Official shop/office phone"
                      className="mt-1 w-full rounded-[8px] border border-[var(--jdh-border-light)] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                      Official Business Email{" "}
                      {verificationMethod === "DOMAIN_EMAIL" ? "*" : ""}
                    </label>
                    <input
                      type="email"
                      required={verificationMethod === "DOMAIN_EMAIL"}
                      value={businessEmail}
                      onChange={(e) => setBusinessEmail(e.target.value)}
                      placeholder="owner@yourbusiness.com"
                      className="mt-1 w-full rounded-[8px] border border-[var(--jdh-border-light)] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                {requiresDocUpload && (
                  <div className="rounded-[8px] border border-dashed border-[var(--jdh-border-mid)] bg-[var(--jdh-surface-muted)] p-4">
                    <label className="block text-[12px] font-bold text-[var(--jdh-text-primary)]">
                      Upload Business Proof ({proofDocType}) *
                    </label>
                    <p className="mt-0.5 text-[11px] text-[var(--jdh-text-muted)]">
                      Upload a clear image or PDF showing the business name{" "}
                      <strong>{directory.name}</strong> and address.
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] bg-[var(--uc-color-3)] px-3.5 py-2 text-[12px] font-semibold text-white hover:opacity-95">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{uploading ? "Uploading..." : "Upload Document"}</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      {proofDocUrl && (
                        <a
                          href={proofDocUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[12px] font-semibold text-[var(--jdh-accent-green)] underline"
                        >
                          ✓ Document uploaded (View)
                        </a>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[12px] font-semibold text-[var(--jdh-text-secondary)]">
                    Additional Notes for Verification Team
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any extra context (e.g. best time for verification call, branch details)..."
                    className="mt-1 w-full rounded-[8px] border border-[var(--jdh-border-light)] px-3 py-2 text-[13px]"
                  />
                </div>

                {user ? (
                  <button
                    type="submit"
                    disabled={submitting || uploading}
                    className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--uc-color-3)] py-3 text-[14px] font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>
                      {submitting
                        ? "Submitting Business Proof..."
                        : "Submit Business Verification Claim"}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="w-full rounded-[8px] bg-[var(--jdh-accent-blue)] py-3 text-[14px] font-semibold text-white hover:bg-[var(--jdh-accent-blue-dark)]"
                  >
                    Sign In / Register to Submit Claim
                  </button>
                )}
                  </form>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <AuthModal
        open={authOpen}
        defaultRole="PROVIDER"
        subtitle={`Sign in or create a Provider account to submit ownership proof for ${directory.name}.`}
        onClose={() => setAuthOpen(false)}
        onSuccess={(loggedIn) => {
          setUser(loggedIn);
          setAuthOpen(false);
        }}
      />
    </div>
  );
}
