"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  Heart,
  LogOut,
  Receipt,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import type { UserProfile } from "@/types/domain";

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
        <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--uc-color-3)] text-[12px] font-bold text-white">
          {initials || "U"}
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
          className={`h-3.5 w-3.5 text-[var(--uc-color-4)] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="font-uc absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-[12px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] shadow-[0_12px_32px_rgba(0,0,0,0.12)]"
        >
          {/* User Identity Header */}
          <div className="border-b border-[var(--uc-color-7)] bg-gradient-to-r from-[#F7F4FF] to-[#EEF4FF] p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--uc-color-3)] text-[14px] font-bold text-white">
                {initials || "U"}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[14px] font-bold text-[var(--uc-color-1)]">
                    {user.name}
                  </p>
                  {user.verificationStatus === "VERIFIED" && (
                    <BadgeCheck className="h-4 w-4 shrink-0 text-[var(--jdh-accent-green)]" />
                  )}
                </div>
                <p className="truncate text-[12px] text-[var(--uc-color-4)]">
                  {user.email}
                </p>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-[200px] px-2.5 py-0.5 text-[10px] font-bold text-white ${
                  isSeeker ? "bg-[var(--jd-bg-dc-primary)]" : "bg-[var(--uc-color-3)]"
                }`}
              >
                {isSeeker ? "Service Seeker" : "Service Provider"}
              </span>
              <span className="rounded-[200px] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[var(--uc-color-2)]">
                {user.city} ({user.market})
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="divide-y divide-[var(--uc-color-7)] py-1">
            {isSeeker ? (
              <div className="py-1">
                <Link
                  href="/dashboard?section=PLANS"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <CalendarClock className="h-4 w-4 text-[var(--uc-color-3)]" />
                  <span>My Plans &amp; Schedule</span>
                </Link>
                <Link
                  href="/dashboard?section=BOOKINGS"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <ClipboardList className="h-4 w-4 text-[var(--jdh-accent-blue)]" />
                  <span>My Bookings &amp; Tracking</span>
                </Link>
                <Link
                  href="/dashboard?section=SAVED"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <Bookmark className="h-4 w-4 text-[var(--uc-color-3)]" />
                  <span>Saved Services</span>
                </Link>
                <Link
                  href="/dashboard?section=FAVORITES"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <Heart className="h-4 w-4 text-[var(--bms-accent)]" />
                  <span>Favorite Businesses</span>
                </Link>
                <Link
                  href="/dashboard?section=TRANSACTIONS"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <Receipt className="h-4 w-4 text-[var(--jdh-accent-green)]" />
                  <span>Transactions &amp; History</span>
                </Link>
                <Link
                  href="/dashboard?section=PROFILE"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <UserCog className="h-4 w-4 text-[var(--uc-color-2)]" />
                  <span>Edit Profile &amp; Verification</span>
                </Link>
              </div>
            ) : (
              <div className="py-1">
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <Briefcase className="h-4 w-4 text-[var(--uc-color-3)]" />
                  <span>Provider Dashboard</span>
                </Link>
                <Link
                  href={`/provider/${user.slug || user.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <Building2 className="h-4 w-4 text-[var(--jdh-accent-blue)]" />
                  <span>Public Business Profile</span>
                </Link>
                <Link
                  href="/dashboard?tab=PROFILE"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-medium text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-light-blues)]"
                >
                  <UserCog className="h-4 w-4 text-[var(--uc-color-2)]" />
                  <span>Edit Profile &amp; KYC Verification</span>
                </Link>
              </div>
            )}

            {user.isAdmin && (
              <div className="py-1">
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] font-semibold text-[var(--uc-color-3)] hover:bg-[var(--jd-bg-blog-card-3)]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Admin Panel</span>
                </Link>
              </div>
            )}

            <div className="py-1">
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
