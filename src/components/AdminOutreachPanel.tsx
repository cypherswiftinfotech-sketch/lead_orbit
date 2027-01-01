"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Mail, MessageSquare, RefreshCw, Send } from "lucide-react";

interface OutreachRow {
  id: string;
  name: string;
  categorySlug: string;
  subCategory: string | null;
  city: string;
  area: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  outreachStatus: string;
  lastOutreachedAt: string | null;
}

export function AdminOutreachPanel() {
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [statusFilter, setStatusFilter] = useState("NOT_CONTACTED");
  const [limit, setLimit] = useState(25);
  const [rows, setRows] = useState<OutreachRow[]>([]);
  const [cityOptions, setCityOptions] = useState<Array<{ city: string; count: number }>>([]);
  const [categoryOptions, setCategoryOptions] = useState<Array<{ slug: string; count: number }>>([]);
  const [counts, setCounts] = useState({
    notContacted: 0,
    emailed: 0,
    whatsappSent: 0,
  });
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [subjectTpl, setSubjectTpl] = useState(
    "{name} is listed free on Lead Orbit ({city}) — Claim & receive leads"
  );
  const [bodyTpl, setBodyTpl] = useState(
    "Hello {name} team,\n\nYour business is listed for free on Lead Orbit under {category} in {city}. There is zero listing fee.\n\nVerify your business ownership here to receive free customer leads directly:\n{claimUrl}\n\nBest regards,\nLead Orbit Team"
  );

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        category,
        city,
        status: statusFilter,
        limit: String(limit),
      });
      const res = await fetch(`/api/admin/outreach?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setRows(json.rows ?? []);
        if (json.counts) setCounts(json.counts);
        if (Array.isArray(json.cities)) setCityOptions(json.cities);
        if (Array.isArray(json.categories)) setCategoryOptions(json.categories);
      }
    } finally {
      setLoading(false);
    }
  }, [category, city, statusFilter, limit]);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  async function handleSendEmailBatch() {
    const emailIds = rows
      .filter((r) => r.email && r.outreachStatus === "NOT_CONTACTED")
      .slice(0, 25)
      .map((r) => r.id);

    if (emailIds.length === 0) {
      setFeedback("No NOT_CONTACTED businesses with an email in the current list.");
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const res = await fetch("/api/admin/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SEND_EMAIL_BATCH",
          ids: emailIds,
          origin,
          subjectTemplate: subjectTpl,
          bodyTemplate: bodyTpl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Batch email failed.");
      } else {
        setFeedback(
          `Processed ${json.sentCount} safe batch email(s) (max 25/batch to protect domain reputation).`
        );
        void loadRows();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkWhatsApp(row: OutreachRow) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const claimUrl = `${origin}/claim/${row.id}`;
    const msg = bodyTpl
      .replace(/\{name\}/gi, row.name)
      .replace(/\{city\}/gi, row.city)
      .replace(/\{category\}/gi, row.categorySlug)
      .replace(/\{claimUrl\}/gi, claimUrl);

    const digits = (row.phone ?? "").replace(/[^\d]/g, "");
    if (digits) {
      window.open(
        `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }

    await fetch("/api/admin/outreach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "MARK_WHATSAPP", id: row.id }),
    });
    void loadRows();
  }

  async function handleExportCsv() {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const res = await fetch("/api/admin/outreach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "EXPORT_CSV",
        categorySlug: category,
        city,
        origin,
      }),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lead-orbit-outreach-${category || "all"}-${city || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--uc-color-1)]">
            Safe Vendor Outreach Center (Anti-Ban Paced)
          </h2>
          <p className="text-[13px] text-[var(--uc-color-4)]">
            Invite unclaimed businesses to verify for free &amp; unlock customer leads. Capped at 25 emails/batch + paced 1-tap WhatsApp to protect your domain &amp; number.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[12px] font-bold">
          <span className="rounded-full bg-[var(--jdh-surface-muted)] px-3 py-1 text-[var(--uc-color-1)]">
            Pending: {counts.notContacted.toLocaleString()}
          </span>
          <span className="rounded-full bg-[var(--jdh-surface-blue)] px-3 py-1 text-[var(--jdh-accent-blue-dark)]">
            Emailed: {counts.emailed.toLocaleString()}
          </span>
          <span className="rounded-full bg-[#EEFBF0] px-3 py-1 text-[var(--jdh-accent-green)]">
            WhatsApp: {counts.whatsappSent.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-[10px] border border-[var(--uc-color-6)] bg-[var(--jd-bg-light-blues)]/60 p-4 sm:grid-cols-5">
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setCity("");
          }}
          className="rounded-[8px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px]"
        >
          <option value="">All Categories ({categoryOptions.reduce((s, c) => s + c.count, 0).toLocaleString()})</option>
          {categoryOptions.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.slug} ({c.count.toLocaleString()})
            </option>
          ))}
        </select>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="rounded-[8px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px]"
        >
          <option value="">All Cities (Top 100 in DB)</option>
          {cityOptions.map((c) => (
            <option key={c.city} value={c.city}>
              {c.city} ({c.count.toLocaleString()})
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-[8px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px]"
        >
          <option value="NOT_CONTACTED">Not Contacted</option>
          <option value="EMAILED">Emailed</option>
          <option value="WHATSAPP_SENT">WhatsApp Sent</option>
          <option value="ALL">All Statuses</option>
        </select>
        <select
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          className="rounded-[8px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px]"
        >
          <option value={10}>Show 10</option>
          <option value={25}>Show 25 (Safe Batch)</option>
          <option value={50}>Show 50</option>
        </select>
        <button
          type="button"
          onClick={() => void loadRows()}
          className="inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px] font-semibold text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-hover)]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Editable Pitch */}
      <div className="grid gap-3 rounded-[10px] border border-[var(--uc-color-6)] bg-white p-4 lg:grid-cols-2">
        <div>
          <label className="block text-[12px] font-bold text-[var(--uc-color-1)]">
            Email Subject Template
          </label>
          <input
            type="text"
            value={subjectTpl}
            onChange={(e) => setSubjectTpl(e.target.value)}
            className="mt-1 w-full rounded-[8px] border border-[var(--uc-color-6)] px-3 py-2 text-[13px]"
          />
          <p className="mt-1 text-[11px] text-[var(--uc-color-4)]">
            Placeholders: <code>{"{name}"}</code>, <code>{"{city}"}</code>,{" "}
            <code>{"{category}"}</code>, <code>{"{claimUrl}"}</code>
          </p>
        </div>
        <div>
          <label className="block text-[12px] font-bold text-[var(--uc-color-1)]">
            Email &amp; WhatsApp Message Template
          </label>
          <textarea
            rows={3}
            value={bodyTpl}
            onChange={(e) => setBodyTpl(e.target.value)}
            className="mt-1 w-full rounded-[8px] border border-[var(--uc-color-6)] px-3 py-2 text-[12px]"
          />
        </div>
      </div>

      {/* Batch Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSendEmailBatch()}
            className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2.5 text-[13px] font-semibold text-white hover:opacity-95 disabled:opacity-60"
          >
            <Mail className="h-4 w-4" />
            <span>
              {busy ? "Sending Batch..." : "Send Safe Email Batch (Max 25)"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--uc-color-6)] bg-white px-4 py-2.5 text-[13px] font-semibold text-[var(--uc-color-1)] hover:bg-[var(--jd-bg-hover)]"
          >
            <Download className="h-4 w-4" />
            <span>Export 200-Row Campaign CSV</span>
          </button>
        </div>
        {feedback && (
          <p className="text-[13px] font-semibold text-[var(--jdh-accent-blue-dark)]">
            {feedback}
          </p>
        )}
      </div>

      {/* Results Table */}
      <div className="overflow-x-auto rounded-[10px] border border-[var(--uc-color-6)]">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-[var(--uc-color-7)]/40 text-[12px] font-bold text-[var(--uc-color-1)]">
            <tr>
              <th className="px-4 py-3">Business</th>
              <th className="px-4 py-3">Category &amp; City</th>
              <th className="px-4 py-3">Reachable Contact</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Paced Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--uc-color-7)] bg-white">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[var(--uc-color-4)]">
                  No matching businesses found for this filter.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--jd-bg-light-blues)]/30">
                  <td className="px-4 py-3 font-semibold text-[var(--uc-color-1)]">
                    {row.name}
                  </td>
                  <td className="px-4 py-3 text-[var(--uc-color-2)]">
                    {row.categorySlug} · {row.city}
                  </td>
                  <td className="px-4 py-3 text-[12px] text-[var(--uc-color-4)]">
                    {row.phone && <div>📞 {row.phone}</div>}
                    {row.email && <div>✉️ {row.email}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-[var(--jdh-surface-muted)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--uc-color-1)]">
                      {row.outreachStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {row.phone && (
                      <button
                        type="button"
                        onClick={() => void handleMarkWhatsApp(row)}
                        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#16A34A] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#15803D]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Send WhatsApp</span>
                        <Send className="h-3 w-3" />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
