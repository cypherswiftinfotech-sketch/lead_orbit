"use client";

import React, { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Globe, Mail, Phone, X } from "lucide-react";
import type {
  EventItem,
  ReferralItem,
  ResaleOfferItem,
  ServiceListingItem,
} from "@/types/domain";

export type ActiveAction =
  | { type: "ENQUIRY"; item: ServiceListingItem }
  | { type: "EVENT"; item: EventItem }
  | { type: "RESALE"; item: ResaleOfferItem }
  | { type: "REFER_PASS"; item: ReferralItem }
  | null;

interface ActionModalProps {
  action: ActiveAction;
  onClose: () => void;
  onCompleted: () => void;
}

export function ActionModal({
  action,
  onClose,
  onCompleted,
}: ActionModalProps) {
  const [requirement, setRequirement] = useState("");
  const [enquiryType, setEnquiryType] = useState<
    "APPOINTMENT" | "CALL_REQUEST" | "ENQUIRY"
  >("APPOINTMENT");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredSlot, setPreferredSlot] = useState("Morning (9 AM - 12 PM)");
  const [serviceAddress, setServiceAddress] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<
    Array<{ id: string; label: string; addressLine: string; city: string; postalCode: string | null }>
  >([]);
  const [phone, setPhone] = useState("");
  const [budget, setBudget] = useState("");
  const [toName, setToName] = useState("");
  const [toEmail, setToEmail] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setRequirement("");
    setEnquiryType("APPOINTMENT");
    setPreferredDate("");
    setPreferredSlot("Morning (9 AM - 12 PM)");
    setServiceAddress("");
    setPhone("");
    setBudget("");
    setToName("");
    setToEmail("");
    setNote("");
    setError(null);
    setSuccessMsg(null);
    if (action?.type === "ENQUIRY") {
      fetch("/api/addresses")
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (Array.isArray(j?.addresses)) {
            setSavedAddresses(j.addresses);
            if (j.addresses.length > 0) {
              const first = j.addresses[0];
              setServiceAddress(
                `${first.label}: ${first.addressLine}, ${first.city}${first.postalCode ? ` - ${first.postalCode}` : ""}`
              );
            }
          }
        })
        .catch(() => {});
    }
  }, [action]);

  useEffect(() => {
    if (!action) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [action, onClose]);

  if (!action) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!action) return;
    setLoading(true);
    setError(null);

    try {
      if (action.type === "ENQUIRY") {
        const res = await fetch("/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            listingId: action.item.id,
            requirement,
            enquiryType,
            preferredDate: enquiryType === "APPOINTMENT" ? preferredDate : null,
            preferredSlot: enquiryType === "APPOINTMENT" ? preferredSlot : null,
            serviceAddress: serviceAddress.trim() || null,
            senderPhone: phone,
            budget,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Failed to send request.");
          return;
        }
        setSuccessMsg(
          enquiryType === "APPOINTMENT"
            ? `Appointment request sent to ${action.item.companyName}. Track confirmation in your Dashboard.`
            : enquiryType === "CALL_REQUEST"
            ? `Callback & connect request sent to ${action.item.companyName}.`
            : `Enquiry sent to ${action.item.companyName}. Track its status in your Dashboard.`
        );
      } else if (action.type === "EVENT") {
        const res = await fetch(`/api/events/${action.item.id}/register`, {
          method: "POST",
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Registration failed.");
          return;
        }
        setSuccessMsg(
          data.alreadyRegistered
            ? `You are already registered. Ticket code: ${data.registration.ticketCode}`
            : `Registration confirmed! Your ticket code is ${data.registration.ticketCode}.`
        );
      } else if (action.type === "RESALE") {
        const res = await fetch(`/api/resales/${action.item.id}/enquire`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: requirement }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Failed to submit request.");
          return;
        }
        setSuccessMsg(
          `Request sent to ${action.item.reseller.companyName ?? action.item.reseller.name} for ${action.item.makerName}.`
        );
      } else if (action.type === "REFER_PASS") {
        const res = await fetch(`/api/referrals/${action.item.id}/hop`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "PASS_ON",
            toName,
            toEmail,
            note,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Failed to refer onward.");
          return;
        }
        setSuccessMsg(
          `Requirement referred to ${toName} (${toEmail}). Your hop is now tracked for reward attribution.`
        );
      }
      onCompleted();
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
      aria-labelledby="action-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="font-uc max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[8px] border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] p-5 shadow-lg sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="action-modal-title"
              className="text-[20px] font-bold leading-[28px] text-[var(--uc-color-1)]"
            >
              {action.type === "ENQUIRY" && `Send enquiry to ${action.item.companyName}`}
              {action.type === "EVENT" && `Register for ${action.item.title}`}
              {action.type === "RESALE" && `Request ${action.item.title}`}
              {action.type === "REFER_PASS" && "Refer this requirement onward"}
            </h2>
            <p className="mt-1 text-[14px] leading-[20px] text-[var(--uc-color-4)]">
              {action.type === "ENQUIRY" &&
                `${action.item.title} · ${action.item.city} · Typical response: ${action.item.responseTime}`}
              {action.type === "EVENT" &&
                `${action.item.mode} · ${action.item.city} · ${
                  action.item.ticketPrice === 0
                    ? "Free registration"
                    : `${action.item.currency} ${action.item.ticketPrice} (simulated ticket checkout)`
                }`}
              {action.type === "RESALE" &&
                `Original maker: ${action.item.makerName} · ${action.item.priceLabel}`}
              {action.type === "REFER_PASS" &&
                `Reward: ${action.item.rewardValue} (${action.item.rewardType})`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[4px] p-1 text-[var(--uc-color-4)] hover:bg-[var(--jd-bg-hover)] hover:text-[var(--uc-color-1)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {successMsg ? (
          <div className="mt-5 rounded-[8px] border border-[var(--uc-color-5)] bg-[var(--jd-bg-light-blues)] p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--jd-bg-green)]" />
              <div>
                <p className="text-[14px] font-semibold text-[var(--uc-color-1)]">
                  {successMsg}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-3 rounded-[8px] bg-[var(--uc-color-3)] px-4 py-2 text-[14px] font-semibold text-[var(--uc-color-8)]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            {action.type === "ENQUIRY" && (
              <>
                <div className="rounded-[8px] border border-[var(--uc-color-5)] bg-[var(--jd-bg-light-blues)] p-3">
                  <p className="text-[12px] font-semibold text-[var(--jd-text-timer-countdown)]">
                    Direct provider contact (unlocked for signed-in users)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-[13px] text-[var(--uc-color-1)]">
                    {action.item.contactPhone && (
                      <a
                        href={`tel:${action.item.contactPhone}`}
                        className="flex items-center gap-1.5 font-semibold text-[var(--uc-color-3)] hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>{action.item.contactPhone}</span>
                      </a>
                    )}
                    {action.item.contactEmail && (
                      <a
                        href={`mailto:${action.item.contactEmail}`}
                        className="flex items-center gap-1.5 font-semibold text-[var(--jd-bg-dc-primary-hover)] hover:underline"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>{action.item.contactEmail}</span>
                      </a>
                    )}
                    {action.item.website && (
                      <a
                        href={action.item.website}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 text-[var(--uc-color-2)] hover:underline"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Website</span>
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[var(--uc-color-1)]">
                    How would you like to connect?
                  </label>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "APPOINTMENT", label: "Book appointment" },
                        { id: "CALL_REQUEST", label: "Request a call" },
                        { id: "ENQUIRY", label: "Send enquiry" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setEnquiryType(opt.id)}
                        className={`rounded-[4px] px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                          enquiryType === opt.id
                            ? "bg-[var(--uc-color-3)] text-[var(--uc-color-8)]"
                            : "border border-[var(--uc-color-6)] bg-[var(--uc-color-8)] text-[var(--uc-color-2)] hover:bg-[var(--jd-bg-hover)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {enquiryType === "APPOINTMENT" && (
                  <div className="space-y-3">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div>
                        <label className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--uc-color-1)]">
                          <Calendar className="h-3.5 w-3.5 text-[var(--uc-color-3)]" />
                          <span>Preferred date *</span>
                        </label>
                        <input
                          type="date"
                          required
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[13px] text-[var(--uc-color-1)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[13px] font-semibold text-[var(--uc-color-1)]">
                          Preferred time slot
                        </label>
                        <select
                          value={preferredSlot}
                          onChange={(e) => setPreferredSlot(e.target.value)}
                          className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] bg-white px-3 py-2 text-[13px] text-[var(--uc-color-1)]"
                        >
                          <option value="Morning (9 AM - 12 PM)">Morning (9 AM - 12 PM)</option>
                          <option value="Afternoon (12 PM - 4 PM)">Afternoon (12 PM - 4 PM)</option>
                          <option value="Evening (4 PM - 7 PM)">Evening (4 PM - 7 PM)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[var(--uc-color-1)]">
                        Service Address (Saved or custom)
                      </label>
                      {savedAddresses.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {savedAddresses.map((sa) => {
                            const formatted = `${sa.label}: ${sa.addressLine}, ${sa.city}${sa.postalCode ? ` - ${sa.postalCode}` : ""}`;
                            return (
                              <button
                                key={sa.id}
                                type="button"
                                onClick={() => setServiceAddress(formatted)}
                                className={`rounded-[200px] border px-2.5 py-0.5 text-[11px] font-semibold ${
                                  serviceAddress === formatted
                                    ? "border-[var(--uc-color-3)] bg-[#F5F1FF] text-[var(--uc-color-3)]"
                                    : "border-[var(--uc-color-6)] bg-white text-[var(--uc-color-2)]"
                                }`}
                              >
                                {sa.label} ({sa.city})
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <input
                        type="text"
                        value={serviceAddress}
                        onChange={(e) => setServiceAddress(e.target.value)}
                        placeholder="Enter service location or pick a saved address above"
                        className="mt-1.5 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[13px] text-[var(--uc-color-1)]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                    Describe what you need
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={requirement}
                    onChange={(e) => setRequirement(e.target.value)}
                    placeholder="Share scope, timeline, and location details..."
                    className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                      Your phone {enquiryType === "CALL_REQUEST" ? "(required)" : "(optional)"}
                    </label>
                    <input
                      type="text"
                      required={enquiryType === "CALL_REQUEST"}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter phone number with country code"
                      className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                      Budget (optional)
                    </label>
                    <input
                      type="text"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="e.g. ₹50,000 or $2,500"
                      className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                    />
                  </div>
                </div>
              </>
            )}

            {action.type === "EVENT" && (
              <div className="rounded-[8px] border border-[var(--uc-color-7)] bg-[var(--jd-bg-light-blues)] p-4 text-[14px] text-[var(--uc-color-2)]">
                <p>
                  <strong>Venue / Link:</strong> {action.item.venueOrLink}
                </p>
                <p className="mt-1">
                  <strong>Seats filled:</strong> {action.item._count.registrations} /{" "}
                  {action.item.capacity}
                </p>
                <p className="mt-2 text-[12px] text-[var(--uc-color-4)]">
                  Confirming issues an instant Lead Orbit ticket code in your Dashboard.
                </p>
              </div>
            )}

            {action.type === "RESALE" && (
              <div>
                <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                  Seats, scope, or deployment question
                </label>
                <textarea
                  required
                  rows={3}
                  value={requirement}
                  onChange={(e) => setRequirement(e.target.value)}
                  placeholder="e.g. Need 15 seats + onboarding for our sales team..."
                  className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                />
              </div>
            )}

            {action.type === "REFER_PASS" && (
              <>
                <div>
                  <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                    Recipient name
                  </label>
                  <input
                    type="text"
                    required
                    value={toName}
                    onChange={(e) => setToName(e.target.value)}
                    placeholder="Person or business who can solve this"
                    className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                    Recipient email
                  </label>
                  <input
                    type="email"
                    required
                    value={toEmail}
                    onChange={(e) => setToEmail(e.target.value)}
                    placeholder="e.g. priya@cloudbridge.in"
                    className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-[var(--uc-color-1)]">
                    Context note (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Why they are a good fit..."
                    className="mt-1 w-full rounded-[4px] border border-[var(--uc-color-6)] px-3 py-2 text-[14px] text-[var(--uc-color-1)]"
                  />
                </div>
              </>
            )}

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
                ? "Submitting..."
                : action.type === "ENQUIRY"
                ? enquiryType === "APPOINTMENT"
                  ? "Confirm appointment request"
                  : enquiryType === "CALL_REQUEST"
                  ? "Request callback"
                  : "Send enquiry"
                : action.type === "EVENT"
                ? action.item.ticketPrice === 0
                  ? "Confirm free registration"
                  : `Confirm ticket (${action.item.currency} ${action.item.ticketPrice})`
                : action.type === "RESALE"
                ? "Request resale offer"
                : "Refer onward"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
