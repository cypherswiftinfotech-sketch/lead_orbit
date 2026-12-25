"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  BadgeCheck,
  BarChart3,
  Building2,
  Clock,
  FileCheck2,
  LocateFixed,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  Upload,
  User as UserIcon,
} from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { COUNTRIES } from "@/lib/countries";
import { detectLiveLocation } from "@/lib/geolocation";
import { computeUserProfileStrength } from "@/lib/profile-strength";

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
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? "");
  const [headline, setHeadline] = useState(user.headline ?? "");
  const [website, setWebsite] = useState(user.website ?? "");
  const [slug, setSlug] = useState(user.slug ?? "");
  const [showPhonePublic, setShowPhonePublic] = useState(user.showPhonePublic ?? true);
  const [showEmailPublic, setShowEmailPublic] = useState(user.showEmailPublic ?? true);
  const [isPublicProfileActive, setIsPublicProfileActive] = useState(
    user.isPublicProfileActive ?? true
  );
  const [phone, setPhone] = useState(user.phone ?? "");
  const [market, setMarket] = useState(user.market);
  const [city, setCity] = useState(user.city);
  const [address, setAddress] = useState(user.address ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [docType, setDocType] = useState(user.verificationDocType ?? DOC_TYPES[0]);
  const [docUrl, setDocUrl] = useState(user.verificationDocUrl ?? "");
  const [locating, setLocating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [addresses, setAddresses] = useState<
    Array<{ id: string; label: string; addressLine: string; city: string; postalCode: string | null }>
  >([]);
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrLine, setAddrLine] = useState("");
  const [addrCity, setAddrCity] = useState(user.city);
  const [addrPin, setAddrPin] = useState("");
  const [addrSaving, setAddrSaving] = useState(false);

  React.useEffect(() => {
    fetch("/api/addresses")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (Array.isArray(j?.addresses)) setAddresses(j.addresses);
      })
      .catch(() => {});
  }, []);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const size = 256;
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext("2d");
            if (!ctx) return reject(new Error("Canvas unavailable"));
            const scale = Math.max(size / img.width, size / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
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
        body: JSON.stringify({ dataUrl, folder: "lead-orbit/avatars" }),
      });
      const json = await res.json();
      if (res.ok && json?.url) {
        setAvatarUrl(json.url);
        setFeedback("Profile photo uploaded! Click Save Profile to apply.");
      } else {
        setError(json?.error ?? "Photo upload failed.");
      }
    } catch {
      setError("Could not upload photo.");
    } finally {
      setAvatarUploading(false);
    }
  }

  async function addSavedAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!addrLine.trim() || !addrCity.trim()) return;
    setAddrSaving(true);
    try {
      const res = await fetch("/api/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: addrLabel,
          addressLine: addrLine,
          city: addrCity,
          postalCode: addrPin || null,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.address) {
        setAddresses((prev) => [json.address, ...prev]);
        setAddrLine("");
        setAddrPin("");
      }
    } finally {
      setAddrSaving(false);
    }
  }

  async function deleteSavedAddress(id: string) {
    await fetch(`/api/addresses?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  }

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
          avatarUrl,
          headline,
          website,
          slug,
          showPhonePublic,
          showEmailPublic,
          isPublicProfileActive,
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

  const strength = computeUserProfileStrength(user);

  return (
    <div className="font-uc space-y-6">
      {/* Unified Bento Header: Verification + Profile Strength + Storefront Shortcuts */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div
          className={`flex flex-col justify-between gap-4 rounded-[12px] border p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] lg:col-span-7 ${
            status === "VERIFIED"
              ? "border-[#BBF7D0] bg-gradient-to-br from-[#ECFDF3] to-white"
              : status === "PENDING"
                ? "border-[var(--jd-bg-stillhavequestion)] bg-gradient-to-br from-[var(--jd-bg-light-blues)] to-white"
                : status === "REJECTED"
                  ? "border-[var(--color-error-border)] bg-[var(--color-error-bg)]"
                  : "border-[var(--uc-color-6)] bg-white"
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] ${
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
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[16px] font-bold text-[var(--uc-color-1)]">
                  Verification Status
                </h2>
                <span
                  className={`rounded-[200px] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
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
              <p className="mt-1 text-[13px] leading-[19px] text-[var(--uc-color-2)]">
                {status === "VERIFIED"
                  ? "Identity & business details approved by Admin. Your listings carry the Verified badge."
                  : status === "PENDING"
                    ? "Document under Admin background review. You will be notified by email once approved."
                    : status === "REJECTED"
                      ? `Action needed${user.verificationNote ? `: ${user.verificationNote}` : ". Please upload a clearer document below."}`
                      : "Upload your ID or business registration below to unlock publishing and the Verified badge."}
              </p>
            </div>
          </div>

          <div className="border-t border-black/5 pt-3">
            <div className="flex items-center justify-between text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-[var(--uc-color-1)]">
                <Award className="h-4 w-4 text-[var(--uc-color-3)]" />
                Profile Strength: {strength.score}% ({strength.level})
              </span>
              {strength.missingTips.length > 0 && (
                <span className="hidden truncate text-[11px] text-[var(--uc-color-4)] sm:inline">
                  Next: {strength.missingTips[0]}
                </span>
              )}
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--uc-color-7)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--uc-color-3)] to-[var(--jdh-accent-green)] transition-all duration-300"
                style={{ width: `${strength.score}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-[12px] border border-[var(--uc-color-5)] bg-gradient-to-br from-[#F7F4FF] via-white to-[#EEF4FF] p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] lg:col-span-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--uc-color-3)]">
              Profile House &amp; Growth Tools
            </p>
            <h3 className="mt-1 text-[15px] font-bold text-[var(--uc-color-1)]">
              Showcase, Visitors &amp; Endorsements
            </h3>
            <p className="mt-1 text-[12px] leading-[18px] text-[var(--uc-color-4)]">
              Pin case studies, see who visited your business page, and manage partner recommendations.
            </p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              href="/profile?section=FEATURED"
              className="flex items-center justify-center gap-1.5 rounded-[8px] bg-[var(--uc-color-3)] px-3 py-2 text-[12px] font-bold text-white transition-opacity hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Featured Work</span>
            </Link>
            <Link
              href="/profile?section=ANALYTICS"
              className="flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[12px] font-bold text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[var(--jdh-accent-blue)]" />
              <span>Visitor Insights</span>
            </Link>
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

          {/* Profile Photo / Company Logo */}
          <div className="flex flex-wrap items-center gap-4 rounded-[8px] border border-[var(--uc-color-7)] bg-[var(--jdh-bg-page)] p-3.5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--uc-color-5)] bg-white">
              {avatarUrl ? (
                <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-[20px] font-bold text-[var(--uc-color-3)]">
                  {name.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-[200px]">
              <p className="text-[13px] font-bold text-[var(--uc-color-1)]">
                {user.role === "SEEKER" ? "Profile Photo" : "Company Logo / Profile Photo"}
              </p>
              <p className="text-[11px] text-[var(--uc-color-4)]">
                Shown on your Profile House and public business storefront
              </p>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-[var(--uc-color-3)] bg-white px-3 py-1 text-[11px] font-bold text-[var(--uc-color-3)] hover:bg-[#F7F4FF]">
                <Upload className="h-3 w-3" />
                <span>{avatarUploading ? "Uploading..." : avatarUrl ? "Change Photo" : "Upload Photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={avatarUploading}
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                1-Line Positioning Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Commercial Interior & Workspace Partner"
                className="mt-1 w-full rounded-[6px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                Website / Portfolio URL
              </label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://yourcompany.com"
                className="mt-1 w-full rounded-[6px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
              />
            </div>
          </div>

          {user.role !== "SEEKER" && (
            <div className="rounded-[8px] border border-[var(--uc-color-7)] bg-[#F7F4FF]/50 p-3.5 space-y-2.5">
              <div>
                <label className="block text-[12px] font-semibold text-[var(--uc-color-1)]">
                  Custom Shareable Business URL Slug
                </label>
                <div className="mt-1 flex items-center rounded-[6px] border border-[var(--uc-color-6)] bg-white px-3 py-1.5 text-[13px]">
                  <span className="text-[var(--uc-color-4)]">/provider/</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="your-business-name"
                    className="ml-1 flex-1 bg-transparent font-semibold text-[var(--uc-color-3)] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-1 text-[12px] font-medium text-[var(--uc-color-2)]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPhonePublic}
                    onChange={(e) => setShowPhonePublic(e.target.checked)}
                    className="accent-[var(--uc-color-3)]"
                  />
                  <span>Show phone publicly</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showEmailPublic}
                    onChange={(e) => setShowEmailPublic(e.target.checked)}
                    className="accent-[var(--uc-color-3)]"
                  />
                  <span>Show email publicly</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublicProfileActive}
                    onChange={(e) => setIsPublicProfileActive(e.target.checked)}
                    className="accent-[var(--uc-color-3)]"
                  />
                  <span>Public storefront active</span>
                </label>
              </div>
            </div>
          )}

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

      {/* Multi-Address Book (JD Xperts convenience) */}
      <section className="rounded-[10px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-6 shadow-[var(--jd-shadow-sm)]">
        <h3 className="flex items-center gap-2 text-[16px] font-bold text-[var(--uc-color-1)]">
          <MapPin className="h-4 w-4 text-[var(--uc-color-3)]" />
          Saved Service Addresses ({addresses.length})
        </h3>
        <p className="mt-0.5 text-[12px] text-[var(--uc-color-4)]">
          Save multiple addresses (Home, Office, Site B) for 1-tap selection during service booking.
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <form onSubmit={addSavedAddress} className="space-y-2.5 lg:col-span-5">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                className="rounded-[6px] border border-[var(--uc-color-6)] px-3 py-2 text-[13px]"
              >
                <option value="Home">Home</option>
                <option value="Office">Office</option>
                <option value="Client Site">Client Site</option>
                <option value="Warehouse">Warehouse</option>
              </select>
              <input
                type="text"
                required
                placeholder="City"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                className="rounded-[6px] border border-[var(--uc-color-6)] px-3 py-2 text-[13px]"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Street, building, landmark..."
              value={addrLine}
              onChange={(e) => setAddrLine(e.target.value)}
              className="w-full rounded-[6px] border border-[var(--uc-color-6)] px-3 py-2 text-[13px]"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="PIN / ZIP (optional)"
                value={addrPin}
                onChange={(e) => setAddrPin(e.target.value)}
                className="w-1/2 rounded-[6px] border border-[var(--uc-color-6)] px-3 py-2 text-[13px]"
              />
              <button
                type="submit"
                disabled={addrSaving}
                className="flex-1 rounded-[6px] bg-[var(--uc-color-1)] px-3 py-2 text-[13px] font-bold text-white hover:opacity-90 disabled:opacity-50"
              >
                {addrSaving ? "Adding..." : "+ Add Address"}
              </button>
            </div>
          </form>

          <div className="space-y-2 lg:col-span-7">
            {addresses.length === 0 ? (
              <div className="rounded-[8px] border border-dashed border-[var(--uc-color-6)] bg-[var(--jdh-bg-page)] p-5 text-center text-[13px] text-[var(--uc-color-4)]">
                No extra saved addresses yet. Add your Home or Office address on the left.
              </div>
            ) : (
              addresses.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--uc-color-7)] p-3"
                >
                  <div>
                    <span className="rounded-[4px] bg-[#F5F1FF] px-2 py-0.5 text-[11px] font-bold text-[var(--uc-color-3)]">
                      {a.label}
                    </span>
                    <p className="mt-1 text-[13px] font-medium text-[var(--uc-color-1)]">
                      {a.addressLine}, {a.city}
                      {a.postalCode ? ` - ${a.postalCode}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteSavedAddress(a.id)}
                    className="text-[12px] font-semibold text-[var(--color-error)] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
