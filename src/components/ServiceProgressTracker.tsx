"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, MessageSquare, Send, XCircle } from "lucide-react";

export interface EnquiryUpdateItem {
  id: string;
  authorName: string;
  authorRole: string;
  statusAfter: string | null;
  message: string;
  createdAt: string;
}

const STAGES = [
  { key: "NEW", label: "Requested" },
  { key: "CONTACTED", label: "Contacted" },
  { key: "QUALIFIED", label: "In Progress" },
  { key: "CLOSED_WON", label: "Completed" },
] as const;

function stageIndex(status: string): number {
  const idx = STAGES.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export function ServiceProgressTracker({
  enquiryId,
  status,
  updates = [],
  viewerRole,
  onUpdated,
}: {
  enquiryId: string;
  status: string;
  updates?: EnquiryUpdateItem[];
  viewerRole: "PROVIDER" | "SEEKER";
  onUpdated: () => void;
}) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(updates.length > 0);

  const isClosedLost = status === "CLOSED_LOST";
  const currentIdx = stageIndex(status);

  async function postUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/enquiries/updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enquiryId, message: message.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to send update.");
        return;
      }
      setMessage("");
      setExpanded(true);
      onUpdated();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mt-3 rounded-[8px] border border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)]/60 p-3">
      {/* Visual Progress Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--jd-text-timer-countdown)]">
          <Clock className="h-3.5 w-3.5 text-[var(--uc-color-3)]" />
          Service Progress Track
        </span>
        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--uc-color-3)] hover:underline"
        >
          <MessageSquare className="h-3 w-3" />
          {expanded
            ? `Hide updates (${updates.length})`
            : `Track & message (${updates.length})`}
        </button>
      </div>

      {isClosedLost ? (
        <div className="mt-2.5 flex items-center gap-2 rounded-[6px] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-3 py-1.5 text-[12px] font-semibold text-[var(--color-error)]">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>Closed / Not Proceeding</span>
        </div>
      ) : (
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          {STAGES.map((st, idx) => {
            const done = idx <= currentIdx;
            const isCurrent = idx === currentIdx;
            return (
              <div key={st.key} className="flex flex-col gap-1">
                <div
                  className={`h-1.5 w-full rounded-[200px] transition-colors ${
                    done
                      ? isCurrent && status !== "CLOSED_WON"
                        ? "bg-[var(--uc-color-3)]"
                        : "bg-[var(--jd-bg-green)]"
                      : "bg-[var(--uc-color-6)]"
                  }`}
                />
                <span
                  className={`flex items-center gap-1 text-[10px] font-semibold leading-tight ${
                    done
                      ? isCurrent && status !== "CLOSED_WON"
                        ? "text-[var(--uc-color-3)]"
                        : "text-[var(--jd-bg-green)]"
                      : "text-[var(--uc-color-4)]"
                  }`}
                >
                  {done && <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />}
                  <span className="truncate">{st.label}</span>
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Two-Way Interaction Timeline & Reply Form */}
      {expanded && (
        <div className="mt-3 space-y-2.5 border-t border-[var(--uc-color-7)] pt-2.5">
          {updates.length === 0 ? (
            <p className="text-[12px] text-[var(--uc-color-4)]">
              No progress messages yet. Post an update below to start tracking together.
            </p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {updates.map((u) => {
                const isProviderMsg = u.authorRole === "PROVIDER";
                return (
                  <div
                    key={u.id}
                    className="rounded-[6px] border border-[var(--uc-color-7)] bg-[var(--uc-color-8)] px-3 py-2 text-[12px]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[var(--uc-color-1)]">
                          {u.authorName}
                        </span>
                        <span
                          className={`rounded-[200px] px-2 py-0.5 text-[10px] font-bold ${
                            isProviderMsg
                              ? "bg-[var(--jd-bg-blog-card-3)] text-[var(--uc-color-3)]"
                              : "bg-[var(--jd-bg-light-blues)] text-[var(--jd-text-timer-countdown)]"
                          }`}
                        >
                          {isProviderMsg ? "Provider" : "Customer"}
                        </span>
                        {u.statusAfter && (
                          <span className="rounded-[4px] bg-[#ECFDF3] px-1.5 py-0.5 text-[10px] font-bold text-[var(--jd-bg-green)]">
                            Stage → {u.statusAfter.replace("_", " ")}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-[var(--uc-color-4)]">
                        {new Date(u.createdAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[var(--uc-color-2)]">{u.message}</p>
                  </div>
                );
              })}
            </div>
          )}

          {error && (
            <p className="text-[11px] font-semibold text-[var(--color-error)]">{error}</p>
          )}

          <form onSubmit={postUpdate} className="flex items-center gap-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                viewerRole === "PROVIDER"
                  ? "Post progress update for customer..."
                  : "Reply or share update with provider..."
              }
              className="flex-1 rounded-[6px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] px-2.5 py-1.5 text-[12px] text-[var(--uc-color-1)] focus:border-[var(--uc-color-3)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !message.trim()}
              className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--uc-color-3)] px-3 py-1.5 text-[12px] font-semibold text-[var(--uc-color-8)] disabled:opacity-50"
            >
              <Send className="h-3 w-3" />
              <span>{sending ? "..." : "Send"}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
