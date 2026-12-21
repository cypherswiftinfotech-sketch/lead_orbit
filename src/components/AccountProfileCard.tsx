"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  Building2,
  Clock,
  FileCheck2,
  LocateFixed,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Upload,
  User as UserIcon,
} from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { COUNTRIES } from "@/lib/countries";
import { detectLiveLocation } from "@/lib/geolocation";

const DOC_TYPES = [
  "Government ID / Passport",
  "Business Registration / GST",
  "PAN / Tax ID",
  "Utility Bill / Address Proof",
];

export function AccountProfileCard({
  user,
  onUpdated,
}: {
  user: UserProfile;
  onUpdated: (updated: UserProfile) => void;
}) {
  const [name, setName] = useState(user.name);
  const [companyName, setCompanyName] = useState(user.companyName ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [market, setMarket] = useState(user.market);
  const [city, setCity] = useState(user.city);
  const [address, setAddress] = useState(user.address ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [docType, setDocType] = useState(user.verificationDocType ?? DOC_TYPES[0]);
  const [docUrl, setDocUrl] = useState(user.verificationDocUrl ?? "");
  const [locating, setLocating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const status = user.verificationStatus ?? "UNVERIFIED";

  async function handleDocUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    setFeedback(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxDim = 960;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext("2d");
            if (!ctx) return reject(new Error("Canvas unavailable"));
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.85));
          };
          img.onerror = reject;
          img.src = String(reader.result);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl, folder: "lead-orbit/kyc" }),
      });
      const json = await res.json();
      if (!res.ok || !json?.url) {
        setError(json?.error ?? "Document upload failed.");
        return;
      }
      setDocUrl(json.url);
      setFeedback("Verification document uploaded! Click Save Profile to submit for admin review.");
    } catch {
      setError("Could not process document image. Please upload a PNG or JPG image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          companyName,
          phone,
          market,
          city,
          address,
          bio,
          verificationDocType: docType,
          verificationDocUrl: docUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save profile.");
        return;
      }
      onUpdated(json.user);
      setFeedback(
        json.user.verificationStatus === "PENDING"
          ? "Profile saved and verification document submitted for admin review."
          : "Profile details updated."
      );
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="font-uc space-y-6">
      {/* Verification Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-[10px] border p-5 ${
          status === "VERIFIED"
            ? "border-[#BBF7D0] bg-[#ECFDF3]"
            : status === "PENDING"
              ? "border-[var(--jd-bg-stillhavequestion)] bg-[var(--jd-bg-light-blues)]"
              : status === "REJECTED"
                ? "border-[var(--color-error-border)] bg-[var(--color-error-bg)]"
                : "border-[var(--uc-color-6)] bg-[var(--uc-color-8)]"
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              status === "VERIFIED"
                ? "bg-[var(--jd-bg-green)] text-white"
                : status === "PENDING"
                  ? "bg-[var(--jd-bg-dc-primary)] text-white"
                  : status === "REJECTED"
                    ? "bg-[var(--color-error)] text-white"
                    : "bg-[var(--uc-color-7)] text-[var(--uc-color-4)]"
            }`}
          >
            {status === "VERIFIED" ? (
              <BadgeCheck className="h-6 w-6" />
            ) : status === "PENDING" ? (
              <Clock className="h-5 w-5" />
            ) : (
              <ShieldAlert className="h-5 w-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-bold text-[var(--uc-color-1)]">
                Account Verification Status:
              </h2>
              <span
                className={`rounded-[200px] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                  status === "VERIFIED"
                    ? "bg-[var(--jd-bg-green)] text-white"
                    : status === "PENDING"
                      ? "bg-[var(--jd-bg-dc-primary)] text-white"
                      : status === "REJECTED"
                        ? "bg-[var(--color-error)] text-white"
                        : "bg-[var(--uc-color-7)] text-[var(--uc-color-2)]"
                }`}
              >
                {status}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-[var(--uc-color-2)]">
              {status === "VERIFIED"
                ? "Your identity and business details are verified by Lead Orbit Admin. Your account carries the Verified trust badge."
                : status === "PENDING"
                  ? "Your verification document is under background review by our Admin team. You will receive an email once approved."
                  : status === "REJECTED"
                    ? `Verification needs attention${user.verificationNote ? `: ${user.verificationNote}` : ". Please upload a clearer document below."}`
                    : "Complete your contact details and upload an ID or business registration document below to earn the Verified badge."}
            </p>
          </div>
        </div>
      </div>

      {/* Personal & Verification Form */}
      <form
        onSubmit={handleSave}
        className="grid gap-6 rounded-[10px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-6 shadow-[var(--jd-shadow-sm)] lg:grid-cols-12"
      >
        {/* Left: Personal & Contact Details */}
        <div className="space-y-4 lg:col-span-7">
          <h3 className="flex items-center gap-2 text-[16px] font-bold text-[var(--jd-text-timer-countdown)]">
            <UserIcon className="h-4 w-4 text-[var(--uc-color-3)]" />
            Personal &amp; Account Information
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                Email Address (Account ID)
              </label>
              <div className="mt-1 flex items-center gap-2 rounded-[6px] border border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)]/60 px-3 py-2 text-[14px] text-[var(--uc-color-4)]">
                <Mail className="h-4 w-4 shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                Phone Number
              </label>
              <div className="relative mt-1">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--uc-color-4)]" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number with country code"
                  className="w-full rounded-[6px] border border-[var(--uc-color-6)] py-2 pl-9 pr-3 text-[14px] text-[var(--uc-color-1)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                Company / Business Name
              </label>
              <div className="relative mt-1">
                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--uc-color-4)]" />
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Optional for seekers"
                  className="w-full rounded-[6px] border border-[var(--uc-color-6)] py-2 pl-9 pr-3 text-[14px] text-[var(--uc-color-1)]"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                Country
              </label>
              <select
                value={market}
                onChange={(e) => setMarket(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                  City *
                </label>
                <button
                  type="button"
                  disabled={locating}
                  onClick={async () => {
                    setLocating(true);
                    setError(null);
                    try {
                      const detected = await detectLiveLocation();
                      setCity(detected.city);
                      if (detected.countryCode) setMarket(detected.countryCode);
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : "Could not detect live location."
                      );
                    } finally {
                      setLocating(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--uc-color-3)] hover:underline"
                >
                  <LocateFixed className="h-3 w-3" />
                  <span>{locating ? "Detecting..." : "Use live location"}</span>
                </button>
              </div>
              <div className="relative mt-1">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--uc-color-4)]" />
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--uc-color-6)] py-2 pl-9 pr-3 text-[14px] text-[var(--uc-color-1)]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
              Street Address / Office Locality
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Building, street, area, PIN / ZIP code"
              className="mt-1 w-full rounded-[6px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
              Bio / About (visible for verification)
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Brief overview of your role, business background, or service expertise..."
              className="mt-1 w-full rounded-[6px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
            />
          </div>
        </div>

        {/* Right: KYC / Background Verification Upload */}
        <div className="flex flex-col justify-between space-y-4 rounded-[10px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] p-5 lg:col-span-5">
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-[16px] font-bold text-[var(--jd-text-timer-countdown)]">
              <FileCheck2 className="h-4 w-4 text-[var(--uc-color-3)]" />
              Background Verification Document
            </h3>
            <p className="text-[12px] leading-[18px] text-[var(--jd-color-414e5a)]">
              Upload an official ID or business registration proof. Our Admin team reviews this document to mark your account as Verified.
            </p>

            <div>
              <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                Document Type
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[13px] text-[var(--uc-color-1)]"
              >
                {DOC_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-[8px] border border-dashed border-[var(--uc-color-3)]/50 bg-[var(--uc-color-8)] p-4 text-center">
              {docUrl ? (
                <div className="space-y-2">
                  <img
                    src={docUrl}
                    alt="Uploaded verification document"
                    className="mx-auto max-h-36 rounded-[6px] border border-[var(--uc-color-6)] object-contain"
                  />
                  <a
                    href={docUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-[12px] font-semibold text-[var(--uc-color-3)] underline"
                  >
                    View uploaded document
                  </a>
                </div>
              ) : (
                <Upload className="mx-auto h-7 w-7 text-[var(--uc-color-3)]" />
              )}

              <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[var(--uc-color-3)] bg-[var(--jd-bg-blog-card-3)] px-3.5 py-1.5 text-[12px] font-bold text-[var(--uc-color-3)] hover:opacity-90">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploading ? "Uploading..." : docUrl ? "Replace Document" : "Upload ID / Proof"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={handleDocUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            {error && (
              <div className="rounded-[6px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-3 py-2 text-[12px] font-semibold text-[var(--color-error)]">
                {error}
              </div>
            )}
            {feedback && (
              <div className="rounded-[6px] border border-[#BBF7D0] bg-[#ECFDF3] px-3 py-2 text-[12px] font-semibold text-[var(--jd-bg-green)]">
                {feedback}
              </div>
            )}
            <button
              type="submit"
              disabled={saving || uploading}
              className="w-full rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2.5 text-[14px] font-bold text-[var(--uc-color-8)] shadow-xs transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Profile & Verification"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
