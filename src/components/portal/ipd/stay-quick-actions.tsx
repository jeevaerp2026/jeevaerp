"use client";

import { useState } from "react";
import { Icon } from "@/components/portal/ui/icons";
import { Spinner } from "@/components/portal/ui/form-atoms";
import { api, ApiClientError } from "@/lib/api-client";

const MODES = ["CASH", "UPI", "CARD", "NETBANKING", "OTHER"] as const;
const money = (v: string | number) =>
  Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export interface CounterBillForCancel {
  id: string;
  receiptNo: string;
  source: string;
  total: string;
  paid: string;
}

/**
 * Cancel/void a Lab, Pharmacy, or Other bill directly from the IPD stay sheet.
 * Preserves ledger/audit compliance, returns pharmacy stock, and cleans up lab
 * tests so the cancelled bill disappears from both the sheet and the final bill.
 */
export function CancelCounterBillDialog({
  bill,
  onClose,
  onDone,
}: {
  bill: CounterBillForCancel;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [reason, setReason] = useState("Entered by mistake");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const paid = Number(bill.paid || 0);
  const srcLabel =
    bill.source === "PHARMACY" ? "Pharmacy bill" : bill.source === "LAB" ? "Lab bill" : "Charge bill";

  async function confirmCancel() {
    if (reason.trim().length < 3) return;
    setBusy(true);
    setErr(null);
    try {
      await api.post(`/billing/invoice/${bill.id}/cancel`, { reason: reason.trim() });
      onDone(`${bill.receiptNo} cancelled and removed from the stay & final bill.`);
    } catch (e) {
      setErr(e instanceof ApiClientError ? e.message : "Could not cancel the bill.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface w-full max-w-md overflow-hidden rounded-xl border border-[#e5e5e5] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--p-border)] px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--p-ink)]">Cancel {bill.receiptNo}?</h3>
            <p className="mt-0.5 text-[12px] text-[var(--p-muted)]">
              {srcLabel} · ₹{money(bill.total)}
            </p>
          </div>
          <button onClick={onClose} className="text-[var(--p-muted)] hover:text-[var(--p-ink)]">
            ✕
          </button>
        </div>

        <div className="space-y-3 p-5 text-[13px] text-[var(--p-text)]">
          <p className="text-[12.5px] leading-relaxed text-[var(--p-muted)]">
            This voids <b>{bill.receiptNo}</b> and removes it from this stay&apos;s open sheet and Detailed/Final bill.
            {bill.source === "PHARMACY" && " Any dispensed medicines are returned to pharmacy stock."}
            {bill.source === "LAB" && " Pending empty lab tests are removed from the lab queue & bill."}
          </p>

          {paid > 0.01 && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
              <b>₹{money(paid)} was already recorded against this bill.</b> Cancelling removes the bill from the stay
              account cleanly.
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[var(--p-muted)]">
              Reason <span className="text-[var(--p-rose)]">*</span>
            </label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Duplicate entry, wrong bill…"
              className="w-full rounded-lg border border-[var(--p-border)] bg-white px-3 py-2 text-sm text-[var(--p-ink)] outline-none focus:border-[var(--p-rose)]"
            />
          </div>

          {err && (
            <div className="rounded-lg bg-[var(--p-rose-soft)] px-3 py-2 text-[12.5px] text-[var(--p-rose)]">
              {err}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-[var(--p-border)] bg-[var(--p-bg)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-[var(--p-border)] bg-white px-3.5 py-2 text-[13px] font-medium text-[var(--p-text)]"
          >
            Keep bill
          </button>
          <button
            type="button"
            onClick={confirmCancel}
            disabled={busy || reason.trim().length < 3}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--p-rose)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            {busy ? <><Spinner size={13} /> Cancelling…</> : "Cancel & remove bill"}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Remove the IPD services discount (sets ₹0.00 on IPD invoice only, never Lab/Pharmacy).
 */
export function RemoveDiscountDialog({
  admissionId,
  ipNumber,
  discountAmount,
  onClose,
  onDone,
}: {
  admissionId: string;
  ipNumber: string;
  discountAmount: string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function confirmRemove() {
    setBusy(true);
    setErr(null);
    try {
      await api.post(`/ipd/admissions/${admissionId}/remove-discount`, {});
      onDone(`Removed ₹${money(discountAmount)} services discount from ${ipNumber}. Detailed bill updated.`);
    } catch (e) {
      setErr(e instanceof ApiClientError ? e.message : "Could not remove the discount.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface w-full max-w-md overflow-hidden rounded-xl border border-[#e5e5e5] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--p-border)] px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--p-ink)]">Remove stay discount?</h3>
            <p className="mt-0.5 text-[12px] text-[var(--p-muted)]">{ipNumber}</p>
          </div>
          <button onClick={onClose} className="text-[var(--p-muted)] hover:text-[var(--p-ink)]">
            ✕
          </button>
        </div>

        <div className="space-y-3 p-5 text-[13px] text-[var(--p-text)]">
          <div className="flex items-center justify-between rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] px-3.5 py-2.5">
            <span className="text-[12.5px] font-medium text-[var(--p-muted)]">Current services discount</span>
            <span className="font-mono text-[15px] font-bold text-[var(--p-ink)]">₹{money(discountAmount)}</span>
          </div>
          <p className="text-[12.5px] leading-relaxed text-[var(--p-muted)]">
            This sets the hospital services discount to <b>₹0.00</b> and re-issues the discharge invoice (lab and
            pharmacy bills are untouched). If the bill was already marked paid, the ₹{money(discountAmount)} difference
            will appear as balance due until settled.
          </p>
          {err && (
            <div className="rounded-lg bg-[var(--p-rose-soft)] px-3 py-2 text-[12.5px] text-[var(--p-rose)]">
              {err}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-[var(--p-border)] bg-[var(--p-bg)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-[var(--p-border)] bg-white px-3.5 py-2 text-[13px] font-medium text-[var(--p-text)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmRemove}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111111] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#262626] disabled:opacity-40"
          >
            {busy ? <><Spinner size={13} /> Removing…</> : "Remove discount"}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Settle the stay balance and any unpaid counter bills to ₹0.00 (both after
 * discharge and on an open stay), with date control to protect today's Day Close.
 */
export function ZeroBalanceDialog({
  admissionId,
  ipNumber,
  discharged,
  stayBalance,
  counterDue,
  onClose,
  onDone,
}: {
  admissionId: string;
  ipNumber: string;
  discharged: boolean;
  stayBalance: string;
  counterDue: string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const stayAmt = Number(stayBalance || 0);
  const counterAmt = Number(counterDue || 0);
  const totalDue = stayAmt + counterAmt;

  const [mode, setMode] = useState<(typeof MODES)[number]>("CASH");
  const [paidOn, setPaidOn] = useState<"BILL_DATE" | "TODAY">(discharged ? "BILL_DATE" : "TODAY");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function confirmSettle() {
    setBusy(true);
    setErr(null);
    try {
      const r = await api.post<{ totalSettled: string }>(`/ipd/admissions/${admissionId}/zero-balance`, {
        mode,
        paidOn,
        ...(reference.trim() ? { reference: reference.trim() } : {}),
      });
      onDone(`Settled ₹${money(r.totalSettled)} on ${ipNumber}. Balance is now ₹0.00.`);
    } catch (e) {
      setErr(e instanceof ApiClientError ? e.message : "Could not settle the balance.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface w-full max-w-md overflow-hidden rounded-xl border border-[#e5e5e5] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--p-border)] px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--p-ink)]">Make stay balance ₹0.00</h3>
            <p className="mt-0.5 text-[12px] text-[var(--p-muted)]">{ipNumber}</p>
          </div>
          <button onClick={onClose} className="text-[var(--p-muted)] hover:text-[var(--p-ink)]">
            ✕
          </button>
        </div>

        <div className="space-y-4 p-5 text-[13px] text-[var(--p-text)]">
          <div className="space-y-1.5 rounded-lg border border-[var(--p-border)] bg-[var(--p-bg)] p-3 text-[12.5px]">
            {stayAmt > 0 && (
              <div className="flex justify-between">
                <span className="text-[var(--p-muted)]">
                  {discharged ? "Discharge invoice due" : "Running stay balance (recorded as advance)"}
                </span>
                <span className="font-mono font-medium text-[var(--p-ink)]">₹{money(stayAmt)}</span>
              </div>
            )}
            {counterAmt > 0 && (
              <div className="flex justify-between">
                <span className="text-[var(--p-muted)]">Unpaid Lab / Pharmacy bills</span>
                <span className="font-mono font-medium text-[var(--p-ink)]">₹{money(counterAmt)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[var(--p-border)] pt-1.5 font-semibold text-[var(--p-ink)]">
              <span>Total to clear to ₹0.00</span>
              <span className="font-mono text-[14px]">₹{money(totalDue)}</span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[var(--p-muted)]">
              Payment mode
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    mode === m
                      ? "bg-[#111111] text-white"
                      : "border border-[var(--p-border)] bg-white text-[var(--p-text)] hover:border-[#111111]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[var(--p-muted)]">
              Day Close date
            </label>
            <div className="space-y-1.5">
              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[var(--p-border)] px-3 py-2 text-[12px]">
                <input
                  type="radio"
                  name="paidOn"
                  checked={paidOn === "BILL_DATE"}
                  onChange={() => setPaidOn("BILL_DATE")}
                  className="mt-0.5"
                />
                <span>
                  <b className="text-[var(--p-ink)]">On bill / discharge date (Insurance adjustment)</b>
                  <span className="block text-[11px] text-[var(--p-muted)]">
                    Keeps today&apos;s Day Close cash drawer unchanged for retrospective claims.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[var(--p-border)] px-3 py-2 text-[12px]">
                <input
                  type="radio"
                  name="paidOn"
                  checked={paidOn === "TODAY"}
                  onChange={() => setPaidOn("TODAY")}
                  className="mt-0.5"
                />
                <span>
                  <b className="text-[var(--p-ink)]">Collected today</b>
                  <span className="block text-[11px] text-[var(--p-muted)]">
                    Patient paid just now — include in today&apos;s Day Close collections.
                  </span>
                </span>
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--p-muted)]">
              Reference (optional)
            </label>
            <input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. Insurance settlement, UPI ref…"
              className="w-full rounded-lg border border-[var(--p-border)] bg-white px-3 py-2 text-sm text-[var(--p-ink)] outline-none focus:border-[#111111]"
            />
          </div>

          {err && (
            <div className="rounded-lg bg-[var(--p-rose-soft)] px-3 py-2 text-[12.5px] text-[var(--p-rose)]">
              {err}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-[var(--p-border)] bg-[var(--p-bg)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-[var(--p-border)] bg-white px-3.5 py-2 text-[13px] font-medium text-[var(--p-text)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmSettle}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--p-teal)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            {busy ? <><Spinner size={13} /> Settling…</> : <><Icon name="check" size={14} /> Confirm ₹0 balance</>}
          </button>
        </div>
      </div>
    </div>
  );
}
