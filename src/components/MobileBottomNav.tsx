"use client";

import React from "react";
import Link from "next/link";
import { Briefcase, Calendar, GitBranch, Package } from "lucide-react";

export function MobileBottomNav({
  activePart,
}: {
  activePart: "LEAD_GEN" | "NETWORKING" | "RESELLING" | "REFER";
}) {
  const items = [
    {
      href: "/services/lead-generation",
      label: "Lead Gen",
      key: "LEAD_GEN" as const,
      icon: Briefcase,
      activeColor: "text-[var(--uc-color-3)]",
    },
    {
      href: "/services/networking-events",
      label: "Events",
      key: "NETWORKING" as const,
      icon: Calendar,
      activeColor: "text-[var(--bms-accent)]",
    },
    {
      href: "/services/reselling",
      label: "Reselling",
      key: "RESELLING" as const,
      icon: Package,
      activeColor: "text-[var(--jdh-accent-burnt)]",
    },
    {
      href: "/services/referrals",
      label: "Referrals",
      key: "REFER" as const,
      icon: GitBranch,
      activeColor: "text-[var(--jd-bg-green)]",
    },
  ];

  return (
    <nav
      aria-label="Mobile platform navigation"
      className="font-jd fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[var(--uc-color-6)] bg-[var(--uc-color-8)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm sm:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activePart === item.key;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-bold transition-colors ${
              isActive ? item.activeColor : "text-[var(--uc-color-4)]"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
