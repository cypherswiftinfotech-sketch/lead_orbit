"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

interface SocialSettings {
  facebookUrl: string | null;
  instagramUrl: string | null;
  twitterUrl: string | null;
  linkedinUrl: string | null;
  youtubeUrl: string | null;
}

function SocialSvg({ name }: { name: "fb" | "ig" | "x" | "in" | "yt" }) {
  if (name === "fb") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V5c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
      </svg>
    );
  }
  if (name === "ig") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
      </svg>
    );
  }
  if (name === "x") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M18.2 3h3.3l-7.2 8.2L22.8 21h-6.6l-5.2-6.8L5 21H1.7l7.7-8.8L1.2 3h6.8l4.7 6.2L18.2 3zm-1.2 16h1.8L6.9 4.9H5l12 14.1z" />
      </svg>
    );
  }
  if (name === "in") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M6.5 8.5a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zM4.9 10.2h3.2V20H4.9v-9.8zm5.3 0h3.1v1.3h.1c.4-.8 1.5-1.6 3.1-1.6 3.3 0 3.9 2.2 3.9 5V20h-3.2v-4.5c0-1.1 0-2.5-1.5-2.5s-1.8 1.2-1.8 2.4V20h-3.2v-9.8z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5A2.7 2.7 0 0 0 2.4 7.2 28.4 28.4 0 0 0 2 12a28.4 28.4 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9A28.4 28.4 0 0 0 22 12a28.4 28.4 0 0 0-.4-4.8zM10 15.2V8.8l5.5 3.2-5.5 3.2z" />
    </svg>
  );
}

export function SiteFooter() {
  const [social, setSocial] = useState<SocialSettings>({
    facebookUrl: null,
    instagramUrl: null,
    twitterUrl: null,
    linkedinUrl: null,
    youtubeUrl: null,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/settings/social")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.settings) {
          setSocial(json.settings);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const rawLinks: { label: string; href: string | null; icon: "fb" | "ig" | "x" | "in" | "yt" }[] = [
    { label: "Facebook", href: social.facebookUrl, icon: "fb" },
    { label: "Instagram", href: social.instagramUrl, icon: "ig" },
    { label: "Twitter / X", href: social.twitterUrl, icon: "x" },
    { label: "LinkedIn", href: social.linkedinUrl, icon: "in" },
    { label: "YouTube", href: social.youtubeUrl, icon: "yt" },
  ];

  const links = rawLinks.flatMap((item) =>
    item.href && item.href.trim().length > 0
      ? [{ label: item.label, href: item.href.trim(), icon: item.icon }]
      : []
  );

  return (
    <footer className="font-jd border-t border-[var(--uc-color-6)] bg-[var(--uc-color-8)] text-[var(--jd-color-414e5a)]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 md:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] px-3 py-1.5 transition-colors hover:border-[var(--jd-bg-dc-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--jd-bg-dc-primary)]"
            >
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-[6px] bg-[var(--uc-color-8)]">
                <img
                  src="/lead-orbit-logo.jpg"
                  alt="Lead Orbit logo"
                  className="h-9 w-9 scale-125 object-contain"
                />
              </span>
              <span className="text-[17px] font-bold tracking-tight text-[var(--jd-text-timer-countdown)]">
                Lead Orbit
              </span>
            </Link>
            <p className="max-w-sm text-[13px] leading-[20px] text-[var(--jd-color-667281)]">
              One global B2B &amp; B2C platform for verified service discovery, networking events, authorized software reselling, and tracked referrals.
            </p>

            {/* Dynamic Social Media Links (managed from Admin Panel) */}
            {links.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {links.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    title={item.label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] text-[var(--jd-text-timer-countdown)] transition-all duration-200 hover:border-[var(--jd-bg-dc-primary)] hover:bg-[var(--jd-bg-dc-primary)] hover:text-[var(--uc-color-8)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--jd-bg-dc-primary)]"
                  >
                    <SocialSvg name={item.icon} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Platform Sections */}
          <div className="space-y-3 md:col-span-2">
            <h3 className="text-[13px] font-bold uppercase tracking-wide text-[var(--jd-text-timer-countdown)]">
              Platform
            </h3>
            <ul className="space-y-2 text-[13px] font-medium text-[var(--jd-color-414e5a)]">
              <li>
                <Link href="/services/lead-generation" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Lead Generation
                </Link>
              </li>
              <li>
                <Link href="/services/networking-events" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Networking Events
                </Link>
              </li>
              <li>
                <Link href="/services/reselling" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Reselling
                </Link>
              </li>
              <li>
                <Link href="/services/referrals" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Referrals
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Sectors */}
          <div className="space-y-3 md:col-span-3">
            <h3 className="text-[13px] font-bold uppercase tracking-wide text-[var(--jd-text-timer-countdown)]">
              Popular Sectors
            </h3>
            <ul className="space-y-2 text-[13px] font-medium text-[var(--jd-color-414e5a)]">
              <li>
                <Link href="/services/home-office-improvement" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Home &amp; Office Improvement
                </Link>
              </li>
              <li>
                <Link href="/services/it-software" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  IT &amp; Software
                </Link>
              </li>
              <li>
                <Link href="/services/marketing-revops" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Marketing &amp; RevOps
                </Link>
              </li>
              <li>
                <Link href="/services/insurance" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Insurance
                </Link>
              </li>
              <li>
                <Link href="/services/real-estate" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Real Estate
                </Link>
              </li>
            </ul>
          </div>

          {/* Account & Access */}
          <div className="space-y-3 md:col-span-2">
            <h3 className="text-[13px] font-bold uppercase tracking-wide text-[var(--jd-text-timer-countdown)]">
              Explore
            </h3>
            <ul className="space-y-2 text-[13px] font-medium text-[var(--jd-color-414e5a)]">
              <li>
                <Link href="/explore" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Browse Categories
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Provider Dashboard
                </Link>
              </li>
              <li>
                <Link href="/" className="transition-colors hover:text-[var(--jd-bg-dc-primary-hover)]">
                  Entry Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Copyright & Credit Bar */}
      <div className="border-t border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-[12px] text-[var(--jd-color-667281)] sm:flex-row sm:px-6">
          <p>
            © {new Date().getFullYear()} Lead Orbit. Developed by{" "}
            <a
              href="https://www.cypherswift.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--jd-bg-dc-primary-hover)] underline decoration-[var(--jd-bg-dc-primary)]/40 underline-offset-4 transition-colors hover:text-[var(--uc-color-3)] hover:decoration-[var(--uc-color-3)]"
            >
              Cypher Swift InfoTech
            </a>
            . All Rights Reserved.
          </p>
          <div className="flex items-center gap-2">
            <span className="rounded-[200px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-0.5 text-[11px] font-semibold text-[var(--jd-text-timer-countdown)]">
              Global · B2B &amp; B2C
            </span>
            <span className="rounded-[200px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-3 py-0.5 text-[11px] font-semibold text-[var(--jd-bg-green)]">
              Verified Reviews
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
