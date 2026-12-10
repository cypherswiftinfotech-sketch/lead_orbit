"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { COUNTRIES } from "@/lib/countries";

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
  const [market, setMarket] = useState<string>("IN");
  const [city, setCity] = useState("");
  const [role, setRole] = useState<"PROVIDER" | "SEEKER">(defaultRole);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRole(defaultRole);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="font-uc w-full max-w-md rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="auth-modal-title"
              className="text-[20px] font-bold leading-[28px] text-[var(--uc-color-1)]"
            >
              {mode === "login" ? "Sign in to Lead Orbit" : "Create your account"}
            </h2>
            <p className="mt-1 text-[14px] leading-[20px] text-[var(--uc-color-4)]">
              {subtitle ??
                (mode === "login"
                  ? "Send enquiries, book appointments, register for events, or list your business."
                  : "One account for India & US across all four platform capabilities.")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="rounded-[4px] p-1 text-[var(--uc-color-4)] transition-colors hover:bg-[var(--jd-bg-hover)] hover:text-[var(--uc-color-1)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex gap-2 border-b border-[var(--uc-color-7)] pb-3">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-[4px] px-3 py-1.5 text-[14px] font-semibold transition-colors ${
              mode === "login"
                ? "bg-[var(--uc-color-3)] text-[var(--uc-color-8)]"
                : "bg-[var(--jd-bg-light-blues)] text-[var(--uc-color-2)] hover:bg-[var(--jd-bg-hover)]"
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
            className={`rounded-[4px] px-3 py-1.5 text-[14px] font-semibold transition-colors ${
              mode === "register"
                ? "bg-[var(--uc-color-3)] text-[var(--uc-color-8)]"
                : "bg-[var(--jd-bg-light-blues)] text-[var(--uc-color-2)] hover:bg-[var(--jd-bg-hover)]"
            }`}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="mt-4 space-y-3">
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
                  <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                    Primary city
                  </label>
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
            <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
              Email address
            </label>
            <input
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
            />
          </div>

          <div>
            <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[4px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-3 py-2 text-[13px] font-medium text-[var(--color-error)]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2.5 text-[14px] font-semibold text-[var(--uc-color-8)] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Sign in"
              : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
