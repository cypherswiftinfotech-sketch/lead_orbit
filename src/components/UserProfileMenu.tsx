"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Heart,
  LogOut,
  Receipt,
  ShieldCheck,
  Sparkles,
  UserCog,
} from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { computeUserProfileStrength } from "@/lib/profile-strength";

function formatCity(city: string) {
  return city
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function UserProfileMenu({
  user,
  onLogout,
}: {
  user: UserProfile;
  onLogout: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const isSeeker = user.role === "SEEKER";
  const strength = computeUserProfileStrength(user);
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-[200px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] py-1 pl-1.5 pr-3 text-left shadow-2xs transition-all hover:border-[var(--uc-color-3)] hover:bg-[var(--jd-bg-light-blues)]"
      >
        <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[var(--uc-color-3)] to-[#4F26C9] text-[12px] font-bold text-white shadow-2xs">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
          ) : (
            initials || "U"
          )}
          {user.verificationStatus === "VERIFIED" && (
            <span
              title="Verified Account"
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[var(--jdh-accent-green)]"
            />
          )}
        </span>
        <span className="hidden max-w-[130px] truncate text-[13px] font-semibold text-[var(--uc-color-1)] sm:inline">
          {user.name}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--uc-color-4)] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="font-uc absolute right-0 z-50 mt-2.5 w-80 overflow-hidden rounded-[14px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] shadow-[0_18px_48px_rgba(15,15,15,0.14)]"
        >
          {/* High-End Identity Header */}
          <div className="border-b border-[var(--uc-color-7)] bg-gradient-to-br from-[#F6F2FF] via-[#F4F7FF] to-white p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[var(--uc-color-3)] to-[#4F26C9] text-[15px] font-bold text-white shadow-xs ring-2 ring-white">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                ) : (
                  initials || "U"
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[15px] font-bold text-[var(--uc-color-1)]">
                    {user.name}
                  </p>
                  {user.verificationStatus === "VERIFIED" && (
                    <BadgeCheck className="h-4 w-4 shrink-0 text-[var(--jdh-accent-green)]" />
                  )}
                </div>
                <p className="truncate text-[12px] text-[var(--uc-color-4)]">
                  {user.email}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-[200px] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white ${
                      isSeeker ? "bg-[var(--jd-bg-dc-primary)]" : "bg-[var(--uc-color-3)]"
                    }`}
                  >
                    {isSeeker ? "Service Seeker" : "Service Provider"}
                  </span>
                  <span className="rounded-[200px] border border-[var(--uc-color-6)] bg-white px-2 py-0.5 text-[10px] font-semibold text-[var(--uc-color-2)]">
                    {formatCity(user.city)} ({user.market})
                  </span>
                  <span className="rounded-[200px] bg-[#EEFBF0] px-2 py-0.5 text-[10px] font-bold text-[var(--jdh-accent-green)]">
                    {strength.score}% {strength.level}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="mt-3.5 flex w-full items-center justify-between rounded-[8px] bg-[var(--uc-color-1)] px-3.5 py-2 text-[12px] font-bold text-white transition-opacity hover:opacity-90"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[var(--uc-color-5)]" />
                Open My Profile House
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* 2x2 Quick Access Tiles */}
          <div className="grid grid-cols-2 gap-2 border-b border-[var(--uc-color-7)] bg-[var(--jdh-bg-page)]/60 p-3">
            <Link
              href="/profile?section=PLANS"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[8px] border border-[var(--uc-color-6)] bg-white p-2.5 text-[12px] font-semibold text-[var(--uc-color-1)] transition-all hover:border-[var(--uc-color-3)] hover:shadow-2xs"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#F5F1FF] text-[var(--uc-color-3)]">
                <CalendarClock className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">My Plans</span>
            </Link>
            <Link
              href="/profile?section=SAVED"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[8px] border border-[var(--uc-color-6)] bg-white p-2.5 text-[12px] font-semibold text-[var(--uc-color-1)] transition-all hover:border-[var(--uc-color-3)] hover:shadow-2xs"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[var(--jdh-surface-blue)] text-[var(--jdh-accent-blue-dark)]">
                <Bookmark className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">Saved</span>
            </Link>
            <Link
              href="/profile?section=FAVORITES"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[8px] border border-[var(--uc-color-6)] bg-white p-2.5 text-[12px] font-semibold text-[var(--uc-color-1)] transition-all hover:border-[var(--bms-accent)] hover:shadow-2xs"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF1F3] text-[var(--bms-accent)]">
                <Heart className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">Favorites</span>
            </Link>
            <Link
              href="/profile?section=TRANSACTIONS"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[8px] border border-[var(--uc-color-6)] bg-white p-2.5 text-[12px] font-semibold text-[var(--uc-color-1)] transition-all hover:border-[var(--jdh-accent-green)] hover:shadow-2xs"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#EEFBF0] text-[var(--jdh-accent-green)]">
                <Receipt className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">History</span>
            </Link>
          </div>

          {/* Structured Menu List */}
          <div className="divide-y divide-[var(--uc-color-7)]">
            <div className="py-1.5">
              <Link
                href="/profile?section=BOOKINGS"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
              >
                <span className="flex items-center gap-2.5">
                  <ClipboardList className="h-4 w-4 text-[var(--jdh-accent-blue)]" />
                  <span>My Bookings &amp; Tracking</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[var(--uc-color-4)]" />
              </Link>
              <Link
                href="/profile?section=PROFILE"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
              >
                <span className="flex items-center gap-2.5">
                  <UserCog className="h-4 w-4 text-[var(--uc-color-2)]" />
                  <span>Edit Profile &amp; KYC Verification</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[var(--uc-color-4)]" />
              </Link>
            </div>

            {!isSeeker && (
              <div className="py-1.5">
                <p className="px-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--uc-color-4)]">
                  Business Workspace
                </p>
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between px-4 py-2 text-[13px] font-semibold text-[var(--uc-color-3)] hover:bg-[var(--jd-bg-blog-card-3)]"
                >
                  <span className="flex items-center gap-2.5">
                    <Briefcase className="h-4 w-4" />
                    <span>Provider Business Dashboard</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/provider/${user.slug || user.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <span className="flex items-center gap-2.5">
                    <Building2 className="h-4 w-4 text-[var(--jdh-accent-blue)]" />
                    <span>Public Business Profile</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--uc-color-4)]" />
                </Link>
              </div>
            )}

            {user.isAdmin && (
              <div className="py-1.5">
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between px-4 py-2 text-[13px] font-semibold text-[var(--uc-color-3)] hover:bg-[var(--jd-bg-blog-card-3)]"
                >
                  <span className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Admin Panel</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            <div className="py-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  void onLogout();
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] font-semibold text-[var(--color-error)] hover:bg-[var(--color-error-bg)]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
