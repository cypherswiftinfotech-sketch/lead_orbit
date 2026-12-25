"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Eye, EyeOff, LocateFixed, Lock, Mail, ShieldCheck, X } from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { COUNTRIES } from "@/lib/countries";
import { detectLiveLocation } from "@/lib/geolocation";
import { computeUserProfileStrength } from "@/lib/profile-strength";

interface AuthModalProps {
  open: boolean;
  defaultRole?: "PROVIDER" | "SEEKER";
  subtitle?: string;
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}

export function AuthModal({
  open,
  defaultRole = "SEEKER",
  subtitle,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [headline, setHeadline] = useState("");
  const [market, setMarket] = useState<string>("IN");
  const [city, setCity] = useState("");
  const [role, setRole] = useState<"PROVIDER" | "SEEKER">(defaultRole);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registeredUser, setRegisteredUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    setRole(defaultRole);
    if (!open) setRegisteredUser(null);
  }, [defaultRole, open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              password,
              companyName: role === "PROVIDER" ? companyName : null,
              headline: headline.trim() || null,
              market,
              city,
              role,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      if (mode === "register") {
        setRegisteredUser(data.user);
        onSuccess(data.user);
        return;
      }
      onSuccess(data.user);
      onClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px] transition-opacity duration-200"
    >
      <div className="font-uc max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] shadow-2xl transition-all duration-200">
        {/* Soft Brand Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)] px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-0.5 shadow-sm">
              <img
                src="/lead-orbit-logo.jpg"
                alt="Lead Orbit"
                className="h-9 w-9 scale-125 object-contain"
              />
            </div>
            <div>
              <h2
                id="auth-modal-title"
                className="text-[19px] font-bold leading-[24px] text-[var(--jd-text-timer-countdown)]"
              >
                {mode === "login" ? "Sign in to Lead Orbit" : "Create your account"}
              </h2>
              <p className="mt-1 text-[13px] leading-[18px] text-[var(--jd-color-414e5a)]">
                {subtitle ??
                  (mode === "login"
                    ? "Send enquiries, book appointments, or list your business."
                    : "One global account across all four platform sections.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="rounded-full border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-1.5 text-[var(--uc-color-4)] transition-colors hover:border-[var(--uc-color-3)] hover:text-[var(--uc-color-1)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {registeredUser ? (() => {
            const strength = computeUserProfileStrength(registeredUser);
            return (
              <div className="space-y-4">
                <div className="rounded-[10px] border border-[var(--uc-color-5)] bg-gradient-to-br from-[#F7F4FF] to-[#EEF4FF] p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[var(--uc-color-3)] text-white">
                      <Award className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-[15px] font-bold text-[var(--uc-color-1)]">
                        Welcome, {registeredUser.name}!
                      </p>
                      <p className="text-[12px] font-semibold text-[var(--uc-color-3)]">
                        Day-0 Profile Strength: {strength.score}% ({strength.level})
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[var(--uc-color-3)] to-[var(--jdh-accent-green)]"
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>
                  {strength.missingTips.length > 0 && (
                    <p className="mt-2.5 text-[12px] text-[var(--uc-color-2)]">
                      Quick wins: {strength.missingTips.slice(0, 3).join(" · ")}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Link
                    href="/profile?section=PROFILE"
                    onClick={onClose}
                    className="flex flex-1 items-center justify-center rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2.5 text-[13px] font-bold text-white hover:opacity-95"
                  >
                    Complete Profile &amp; Photo →
                  </Link>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-[8px] border border-[var(--uc-color-6)] px-4 py-2.5 text-[13px] font-semibold text-[var(--uc-color-2)] hover:bg-[var(--jd-bg-hover)]"
                  >
                    Continue
                  </button>
                </div>
              </div>
            );
          })() : (
          <>
          {/* Segmented Pill Toggle */}
          <div className="grid grid-cols-2 rounded-[200px] bg-[var(--uc-color-7)] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-[200px] py-2 text-[13px] font-semibold transition-all duration-200 ${
                mode === "login"
                  ? "bg-[var(--uc-color-8)] text-[var(--uc-color-3)] shadow-sm"
                  : "text-[var(--uc-color-2)] hover:text-[var(--uc-color-1)]"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-[200px] py-2 text-[13px] font-semibold transition-all duration-200 ${
                mode === "register"
                  ? "bg-[var(--uc-color-8)] text-[var(--uc-color-3)] shadow-sm"
                  : "text-[var(--uc-color-2)] hover:text-[var(--uc-color-1)]"
              }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={handleSubmit} autoComplete="off" className="mt-5 space-y-3.5">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                  Account type
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole("SEEKER")}
                    className={`rounded-[6px] border px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
                      role === "SEEKER"
                        ? "border-[var(--jd-bg-dc-primary)] bg-[var(--jd-bg-light-blues)] text-[var(--jd-text-timer-countdown)]"
                        : "border-[var(--uc-color-6)] bg-[var(--uc-color-8)] text-[var(--uc-color-2)]"
                    }`}
                  >
                    Service Seeker
                    <span className="block text-[11px] font-normal text-[var(--uc-color-4)]">
                      Book services & events
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("PROVIDER")}
                    className={`rounded-[6px] border px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
                      role === "PROVIDER"
                        ? "border-[var(--uc-color-3)] bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]"
                        : "border-[var(--uc-color-6)] bg-[var(--uc-color-8)] text-[var(--uc-color-2)]"
                    }`}
                  >
                    Service Provider
                    <span className="block text-[11px] font-normal text-[var(--uc-color-4)]">
                      List business & services
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rohan Deshmukh"
                  className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                />
              </div>

              {role === "PROVIDER" && (
                <div>
                  <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                    Business or company name
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Apex Advisory"
                    className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                  1-Line Positioning Headline (optional)
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder={
                    role === "PROVIDER"
                      ? "e.g. Turnkey Commercial Interiors & Workspace Design"
                      : "e.g. Operations Lead looking for B2B & home services"
                  }
                  className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                    Country
                  </label>
                  <select
                    value={market}
                    onChange={(e) => setMarket(e.target.value)}
                    className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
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
                    <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                      Primary city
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
                            err instanceof Error
                              ? err.message
                              : "Could not detect live location."
                          );
                        } finally {
                          setLocating(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--uc-color-3)] hover:underline disabled:opacity-50"
                    >
                      <LocateFixed className="h-3 w-3" />
                      <span>{locating ? "Detecting..." : "Use live location"}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Enter your city"
                    className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                  />
                </div>
              </div>
            </>
          )}

            <div>
              <label className="block text-[13px] font-semibold text-[var(--uc-color-1)]">
                Email address
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--uc-color-4)]" />
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-[8px] border border-[var(--uc-color-6)] py-2.5 pl-9 pr-3 text-[14px] text-[var(--uc-color-1)] transition-colors focus:border-[var(--uc-color-3)] focus:outline-none focus:ring-2 focus:ring-[var(--uc-color-5)]/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[var(--uc-color-1)]">
                Password
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--uc-color-4)]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-[8px] border border-[var(--uc-color-6)] py-2.5 pl-9 pr-10 text-[14px] text-[var(--uc-color-1)] transition-colors focus:border-[var(--uc-color-3)] focus:outline-none focus:ring-2 focus:ring-[var(--uc-color-5)]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[4px] p-1 text-[var(--uc-color-4)] hover:text-[var(--uc-color-1)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[8px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-3 py-2 text-[13px] font-medium text-[var(--color-error)]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-[8px] bg-[var(--uc-color-3)] px-4 py-3 text-[15px] font-semibold text-[var(--uc-color-8)] shadow-sm transition-all duration-200 hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Sign in"
                : "Create account"}
            </button>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-[var(--uc-color-4)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--jd-bg-green)]" />
              <span>Secure authentication · Email notifications enabled</span>
            </p>
          </form>
          </>
          )}
        </div>
      </div>
    </div>
  );
}
