"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLine, OrderMethod, OrderTiming } from "@/lib/types";

interface BasketState {
  lines: CartLine[];
  method: OrderMethod;
  timing: OrderTiming;
  scheduledDate: string | null; // "YYYY-MM-DD"
  scheduledTime: string | null; // "HH:mm"
  promoCode: string;
  // Two-digit table number (01-30) captured from a `?table=NN` QR link at
  // the Elm Tree Social Club (see TableNumberCapture). Deliberately NOT
  // reset by clear() — the customer is still sitting at the same table and
  // may order again — and never user-editable: it only ever changes by
  // scanning a (possibly different) table's QR code.
  tableNumber: string | null;
  // Stable id for the current checkout attempt, sent to the server as an
  // idempotency key. Lazily generated (not on every page load — only once
  // checkout actually starts) and persisted alongside the rest of the
  // basket via zustand's localStorage middleware, so it survives a page
  // refresh mid-checkout — the whole point is that a refresh-and-resubmit
  // reuses the SAME key rather than looking like a brand new order. Reset to
  // null by clear() on completion and by every mutator that changes what's
  // actually being priced (items, method, timing, schedule, promo) — without
  // that, editing the basket after an earlier abandoned checkout attempt
  // would resubmit under the old id and the server would hand back that
  // stale order's total instead of pricing the edited basket.
  checkoutAttemptId: string | null;
  addLine: (line: Omit<CartLine, "lineId">) => void;
  removeLine: (lineId: string) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  clear: () => void;
  setMethod: (method: OrderMethod) => void;
  setTiming: (timing: OrderTiming) => void;
  setSchedule: (date: string | null, time: string | null) => void;
  setPromoCode: (code: string) => void;
  setTableNumber: (tableNumber: string | null) => void;
  ensureCheckoutAttemptId: () => string;
  itemCount: () => number;
  subtotalMinor: () => number;
}

function lineTotal(line: CartLine): number {
  const modTotal = line.modifiers.reduce((sum, m) => sum + m.priceMinor, 0);
  return (line.basePriceMinor + modTotal) * line.quantity;
}

export const useBasketStore = create<BasketState>()(
  persist(
    (set, get) => ({
      lines: [],
      method: "collection",
      timing: "asap",
      scheduledDate: null,
      scheduledTime: null,
      promoCode: "",
      tableNumber: null,
      checkoutAttemptId: null,
      addLine: (line) =>
        set((state) => ({
          lines: [...state.lines, { ...line, lineId: crypto.randomUUID() }],
          checkoutAttemptId: null,
        })),
      removeLine: (lineId) =>
        set((state) => ({ lines: state.lines.filter((l) => l.lineId !== lineId), checkoutAttemptId: null })),
      updateQuantity: (lineId, quantity) =>
        set((state) => ({
          lines:
            quantity <= 0
              ? state.lines.filter((l) => l.lineId !== lineId)
              : state.lines.map((l) => (l.lineId === lineId ? { ...l, quantity } : l)),
          checkoutAttemptId: null,
        })),
      clear: () =>
        set({ lines: [], promoCode: "", scheduledDate: null, scheduledTime: null, timing: "asap", checkoutAttemptId: null }),
      setMethod: (method) => set({ method, checkoutAttemptId: null }),
      setTiming: (timing) =>
        set({
          timing,
          checkoutAttemptId: null,
          ...(timing === "asap" ? { scheduledDate: null, scheduledTime: null } : {}),
        }),
      setSchedule: (scheduledDate, scheduledTime) => set({ scheduledDate, scheduledTime, checkoutAttemptId: null }),
      setPromoCode: (promoCode) => set({ promoCode, checkoutAttemptId: null }),
      setTableNumber: (tableNumber) => set({ tableNumber }),
      ensureCheckoutAttemptId: () => {
        const existing = get().checkoutAttemptId;
        if (existing) return existing;
        const id = crypto.randomUUID();
        set({ checkoutAttemptId: id });
        return id;
      },
      itemCount: () => get().lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotalMinor: () => get().lines.reduce((sum, l) => sum + lineTotal(l), 0),
    }),
    { name: "piccolo-basket" }
  )
);

export { lineTotal };
