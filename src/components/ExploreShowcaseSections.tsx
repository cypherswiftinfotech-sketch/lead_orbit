"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  GitBranch,
  Layers,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export function ExploreShowcaseSections() {
  return (
    <div className="space-y-0">
      {/* SECTION 1 — Who We Are & What Lead Orbit Is All About (Justdial Marketing Design System) */}
      <section
        aria-labelledby="about-leadorbit-heading"
        className="font-jd border-t border-[var(--uc-color-7)] bg-[var(--uc-color-8)] py-12 sm:py-16"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-[20px] bg-[var(--jd-bg-light-blues)] px-3.5 py-1 text-[12px] font-bold text-[var(--jd-text-timer-countdown)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--jd-bg-dc-primary)]" />
              About Lead Orbit · Who We Are
            </span>
            <h2
              id="about-leadorbit-heading"
              className="mt-3 text-[26px] font-bold leading-[34px] text-[var(--jd-text-timer-countdown)] sm:text-[32px] sm:leading-[40px]"
            >
              One Global Ecosystem for Verified Business Growth
            </h2>
            <p className="mt-3 text-[15px] leading-[24px] text-[var(--jd-color-414e5a)] sm:text-[16px]">
              Lead Orbit bridges the gap between high-intent customers and verified service providers. Instead of scattered directories, unverified reviews, and untracked referrals, we unify <strong>Lead Generation</strong>, <strong>Networking Events</strong>, <strong>Software Reselling</strong>, and <strong>Multi-Hop Referrals</strong> into a single transparent marketplace.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-[10px] border border-[var(--jd-bg-stillhavequestion)] bg-[var(--jd-bg-light-blues)] p-3.5">
                <p className="text-[20px] font-extrabold text-[var(--jd-bg-dc-primary-hover)]">4-in-1</p>
                <p className="mt-0.5 text-[12px] font-medium text-[var(--jd-color-414e5a)]">Growth Modules</p>
              </div>
              <div className="rounded-[10px] border border-[var(--jd-bg-stillhavequestion)] bg-[var(--jd-bg-light-blues)] p-3.5">
                <p className="text-[20px] font-extrabold text-[var(--jd-bg-green)]">100%</p>
                <p className="mt-0.5 text-[12px] font-medium text-[var(--jd-color-414e5a)]">KYC-Verified Providers</p>
              </div>
              <div className="col-span-2 rounded-[10px] border border-[var(--jd-bg-stillhavequestion)] bg-[var(--jd-bg-light-blues)] p-3.5 sm:col-span-1">
                <p className="text-[20px] font-extrabold text-[var(--uc-color-3)]">Global</p>
                <p className="mt-0.5 text-[12px] font-medium text-[var(--jd-color-414e5a)]">Live &amp; Profile Location</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-[16px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] shadow-[var(--jd-shadow-sm)]">
              <img
                src="/cards/it-software.jpg"
                alt="Lead Orbit collaborative business platform"
                className="h-64 w-full object-cover sm:h-72"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-end justify-between gap-3 text-white">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#93C5FD]">
                    Built for B2B &amp; B2C Trust
                  </p>
                  <p className="mt-1 text-[18px] font-bold leading-[24px]">
                    Transparent Ranking · Live Progress Tracking · Instant Alerts
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — Who Can Get Benefits From This (Urban Company Design System) */}
      <section
        aria-labelledby="who-benefits-heading"
        className="font-uc border-t border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)] py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-[200px] border border-[var(--uc-color-5)] bg-[var(--uc-color-8)] px-3.5 py-1 text-[12px] font-semibold text-[var(--uc-color-3)]">
              <Users className="h-3.5 w-3.5" />
              Who Benefits from Lead Orbit
            </span>
            <h2
              id="who-benefits-heading"
              className="mt-3 text-[26px] font-bold leading-[34px] text-[var(--uc-color-1)] sm:text-[30px]"
            >
              Designed for Every Participant in the Service Economy
            </h2>
            <p className="mt-2 text-[15px] leading-[22px] text-[var(--uc-color-2)]">
              Whether you are hiring an expert, growing your business, or connecting partners, every role gets purpose-built tools.
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {/* Persona 1: Service Seekers */}
            <div className="flex flex-col justify-between rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-6 transition-transform duration-200 hover:-translate-y-0.5">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-[var(--jd-bg-light-blues)] text-[var(--jd-bg-dc-primary)]">
                  <Search className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-[19px] font-bold text-[var(--uc-color-1)]">
                  Service Seekers &amp; Buyers
                </h3>
                <p className="mt-2 text-[14px] leading-[21px] text-[var(--uc-color-2)]">
                  Browse verified providers freely without clutter. Rank results by your exact priority—location, rating, or response speed.
                </p>
                <ul className="mt-4 space-y-2 text-[13px] text-[var(--uc-color-2)]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--uc-color-3)]" />
                    <span>Book appointments &amp; call requests directly</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--uc-color-3)]" />
                    <span>Track live service progress on your profile</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--uc-color-3)]" />
                    <span>Submit verified, booking-backed reviews</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/services/lead-generation"
                className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--uc-color-3)] hover:underline"
              >
                <span>Explore verified services</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Persona 2: Business Owners & Providers */}
            <div className="flex flex-col justify-between rounded-[8px] border-2 border-[var(--uc-color-3)] bg-[var(--uc-color-8)] p-6 shadow-sm transition-transform duration-200 hover:-translate-y-0.5">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <span className="rounded-[200px] bg-[var(--jd-bg-blog-card-3)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--uc-color-3)]">
                    For Businesses
                  </span>
                </div>
                <h3 className="mt-4 text-[19px] font-bold text-[var(--uc-color-1)]">
                  Business Owners &amp; Providers
                </h3>
                <p className="mt-2 text-[14px] leading-[21px] text-[var(--uc-color-2)]">
                  Complete Admin KYC verification to unlock publishing, upload Cloudinary service photos, and rank organically via GMB signals.
                </p>
                <ul className="mt-4 space-y-2 text-[13px] text-[var(--uc-color-2)]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jd-bg-green)]" />
                    <span>Instant email alerts on every customer lead</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jd-bg-green)]" />
                    <span>Two-way progress tracker with customers</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jd-bg-green)]" />
                    <span>Earn Verified trust badges &amp; higher rank</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/dashboard"
                className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--uc-color-3)] hover:underline"
              >
                <span>Open Provider Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Persona 3: Resellers, Organizers & Referrers */}
            <div className="flex flex-col justify-between rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-6 transition-transform duration-200 hover:-translate-y-0.5">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-[#ECFDF3] text-[var(--jd-bg-green)]">
                  <GitBranch className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-[19px] font-bold text-[var(--uc-color-1)]">
                  Event Hosts, Resellers &amp; Partners
                </h3>
                <p className="mt-2 text-[14px] leading-[21px] text-[var(--uc-color-2)]">
                  Expand beyond direct services by hosting ticketed networking summits, reselling software, and passing tracked referrals.
                </p>
                <ul className="mt-4 space-y-2 text-[13px] text-[var(--uc-color-2)]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jd-bg-green)]" />
                    <span>Instant event ticket codes &amp; capacity tracking</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jd-bg-green)]" />
                    <span>Maker-attributed software resale offers</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--jd-bg-green)]" />
                    <span>Multi-hop referral chains with reward tracking</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/services/referrals"
                className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--jd-bg-green)] hover:underline"
              >
                <span>See tracked referrals</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — What You Can See Inside Each Module (BookMyShow Visual Showcase Style) */}
      <section
        aria-labelledby="what-you-see-heading"
        className="font-bms border-t border-black/5 bg-[var(--bms-bg)] py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-[20px] bg-[#FFF0F2] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--bms-accent)]">
                <Layers className="h-3.5 w-3.5" />
                Inside the Platform
              </span>
              <h2
                id="what-you-see-heading"
                className="mt-2 text-[24px] font-bold leading-[30px] text-[var(--bms-text-primary)] sm:text-[28px]"
              >
                What You Can See &amp; Do Across All 4 Modules
              </h2>
            </div>
            <p className="max-w-md text-[14px] text-[var(--bms-text-body)]">
              Click any module below to jump straight into its dedicated, purpose-built interface.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Lead Generation",
                subtitle: "Verified Providers & GMB Search",
                desc: "Discover ranked B2B & B2C businesses, inspect Rank 0–100 breakdowns, and book appointments.",
                href: "/services/lead-generation",
                image: "/cards/home-office-improvement.jpg",
                gradient: "linear-gradient(180deg, rgba(15,23,42,0.15) 0%, rgba(15,23,42,0.88) 100%)",
                badge: "Rank & Book",
                icon: Briefcase,
              },
              {
                title: "Networking Events",
                subtitle: "Online, Offline & Hybrid Summits",
                desc: "Browse visual event categories, check live seat availability, and receive instant ticket codes.",
                href: "/services/networking-events",
                image: "/events/tech-summit.jpg",
                gradient: "linear-gradient(180deg, rgba(220,53,75,0.18) 0%, rgba(15,23,42,0.9) 100%)",
                badge: "Live Tickets",
                icon: Calendar,
              },
              {
                title: "Software Reselling",
                subtitle: "Maker-Attributed Partner Deals",
                desc: "Explore authorized SaaS and service resale packages with clear maker names and margins.",
                href: "/services/reselling",
                image: "/cards/reselling.jpg",
                gradient: "linear-gradient(180deg, rgba(180,83,9,0.18) 0%, rgba(15,23,42,0.9) 100%)",
                badge: "Partner Margins",
                icon: Package,
              },
              {
                title: "Tracked Referrals",
                subtitle: "Multi-Hop Requirement Passing",
                desc: "Pass client requirements onward to trusted specialists and track every hop until reward payout.",
                href: "/services/referrals",
                image: "/cards/referrals.jpg",
                gradient: "linear-gradient(180deg, rgba(2,124,10,0.18) 0%, rgba(15,23,42,0.9) 100%)",
                badge: "Hop Tracking",
                icon: GitBranch,
              },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="group relative flex h-80 flex-col justify-between overflow-hidden rounded-[10px] border border-black/10 bg-[var(--bms-white)] shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                >
                  <img
                    src={mod.image}
                    alt={mod.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0" style={{ background: mod.gradient }} />
                  <div className="relative flex items-center justify-between p-4">
                    <span className="inline-flex items-center gap-1 rounded-[20px] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--bms-text-primary)]">
                      <Icon className="h-3.5 w-3.5 text-[var(--bms-accent)]" />
                      {mod.badge}
                    </span>
                  </div>
                  <div className="relative p-5 text-white">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                      {mod.subtitle}
                    </p>
                    <h3 className="mt-1 text-[20px] font-bold leading-[24px]">
                      {mod.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-[19px] text-white/90">
                      {mod.desc}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-bold text-white">
                      <span>Open module</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4 — Trust, Verification & GMB Architecture (Justdial E-Commerce Trust System) */}
      <section
        aria-labelledby="trust-architecture-heading"
        className="font-jdh border-t border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-card)] py-12 sm:py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--jdh-border-subtle)] pb-6 md:flex-row md:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#ECFDF3] px-2.5 py-1 text-[11px] font-bold text-[var(--jdh-accent-green)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                How Trust &amp; Quality Are Guaranteed
              </span>
              <h2
                id="trust-architecture-heading"
                className="mt-2 text-[22px] font-bold text-[var(--jdh-text-primary)] sm:text-[26px]"
              >
                Built-In Verification, Ranking &amp; Live Tracking Cycle
              </h2>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 self-start rounded-[6px] bg-[var(--jdh-accent-blue)] px-4 py-2 text-[13px] font-bold text-white transition-colors hover:bg-[var(--jdh-accent-blue-dark)] md:self-auto"
            >
              <span>Switch Role or Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Admin KYC Verification",
                desc: "Every service provider submits ID or business proof and is background-verified by Admin before listings go live.",
                icon: BadgeCheck,
                accent: "text-[var(--jdh-accent-green)] bg-[#ECFDF3]",
              },
              {
                step: "02",
                title: "Requirement-Weighted Search",
                desc: "Our GMB-style engine scores Relevance, Proximity & Prominence—and adapts weights to your priority.",
                icon: Search,
                accent: "text-[var(--jdh-accent-blue-dark)] bg-[var(--jdh-surface-blue)]",
              },
              {
                step: "03",
                title: "Shared Progress Tracker",
                desc: "Both customer and provider see the exact 4-stage booking progress and exchange live timeline updates.",
                icon: Layers,
                accent: "text-[var(--uc-color-3)] bg-[var(--jd-bg-blog-card-3)]",
              },
              {
                step: "04",
                title: "Verified-Only Reviews",
                desc: "Zero fake or duplicate ratings. Only real users who booked a service can submit one verified review.",
                icon: ShieldCheck,
                accent: "text-[var(--jdh-accent-burnt)] bg-[var(--jd-bg-avatar-odd)]",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-[10px] border border-[var(--jdh-border-subtle)] bg-[var(--jdh-bg-page)]/60 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-[8px] ${item.accent}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-[12px] font-bold text-[var(--jdh-text-muted)]">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[16px] font-bold text-[var(--jdh-text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-[20px] text-[var(--jdh-text-body)]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
