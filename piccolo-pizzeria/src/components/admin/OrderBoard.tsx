"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BellRing, RefreshCw } from "lucide-react";
import { OrderCard } from "@/components/admin/OrderCard";
import { PrepTimeControl } from "@/components/admin/PrepTimeControl";
import { WalkInLogger } from "@/components/admin/WalkInLogger";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { OrderRecord, OrderStatus, WalkInBooking } from "@/lib/types";

/**
 * Plays a short two-note chime via the Web Audio API — no audio file to
 * ship or license. iOS/Safari only allows an AudioContext to produce sound
 * after it's created or resumed from within a user-gesture call stack, so
 * this is only ever invoked through the "Enable order alerts" button below;
 * once resumed, the same context can play again later without a fresh gesture.
 */
function playChime(ctx: AudioContext) {
  const now = ctx.currentTime;
  [784, 1047].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const start = now + i * 0.14;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.35, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.4);
  });
}

/** Same rule as the board's own visibility filter below — a cash order is real the moment it's "received", regardless of paymentStatus. */
function isNewOrderAlert(o: OrderRecord): boolean {
  return o.status === "received" && (o.paymentStatus === "paid" || o.paymentMethod === "cash");
}

const COLUMNS: { status: OrderStatus; label: string }[] = [
  { status: "received", label: "New" },
  { status: "accepted", label: "Accepted" },
  { status: "preparing", label: "Preparing" },
  { status: "ready", label: "Ready" },
  { status: "completed", label: "Completed" },
  { status: "cancelled", label: "Cancelled" },
];

export function OrderBoard({
  initialOrders,
  minPrepMinutes,
  currentWaitMinutes,
  initialWalkIns,
  slotIntervalMinutes,
}: {
  initialOrders: OrderRecord[];
  minPrepMinutes: number;
  currentWaitMinutes: number;
  initialWalkIns: WalkInBooking[];
  slotIntervalMinutes: number;
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [refreshing, setRefreshing] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const seenReceivedIdsRef = useRef<Set<string>>(new Set(initialOrders.filter(isNewOrderAlert).map((o) => o.id)));

  function applyOrders(next: OrderRecord[]) {
    const nextReceivedIds = new Set(next.filter(isNewOrderAlert).map((o) => o.id));
    const hasNewOrder = [...nextReceivedIds].some((id) => !seenReceivedIdsRef.current.has(id));
    if (hasNewOrder && audioCtxRef.current) playChime(audioCtxRef.current);
    seenReceivedIdsRef.current = nextReceivedIds;
    setOrders(next);
  }

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        applyOrders(data.orders ?? []);
      }
    } finally {
      setRefreshing(false);
    }
  }

  function enableAlerts() {
    if (!audioCtxRef.current) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new Ctor();
    }
    audioCtxRef.current.resume();
    playChime(audioCtxRef.current);
    setAlertsEnabled(true);
  }

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("admin-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(refresh, 400);
      })
      .subscribe();

    // Safety net: the postgres_changes subscription above can miss events (a
    // dropped socket, the device waking from sleep) with nothing visible to
    // tell staff it's gone quiet, so poll regardless of whether it's working.
    const pollId = setInterval(refresh, 45_000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollId);
    };
  }, []);

  // A tablet propped up in the trailer all shift is exactly the case the
  // Screen Wake Lock API exists for; it's released whenever the tab is
  // backgrounded, so it's re-acquired on every return to the foreground.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    async function acquire() {
      try {
        lock = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {
        // Unsupported or refused — the board still works, it just won't stop the screen sleeping.
      }
    }
    acquire();
    function onVisible() {
      if (document.visibilityState === "visible" && !lock) acquire();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release();
    };
  }, []);

  // A cash order never reaches paymentStatus "paid" until staff collect it
  // in person — potentially the whole shift — so it must still show up here
  // by payment method alone, not wait on payment like a card order does.
  const visibleOrders = orders.filter((o) => o.paymentStatus === "paid" || o.paymentMethod === "cash");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl text-char-900">Live Orders</h1>
        <div className="flex items-center gap-3">
          <PrepTimeControl minPrepMinutes={minPrepMinutes} currentWaitMinutes={currentWaitMinutes} />
          <WalkInLogger initialWalkIns={initialWalkIns} slotIntervalMinutes={slotIntervalMinutes} />
          <button
            onClick={enableAlerts}
            disabled={alertsEnabled}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
              alertsEnabled ? "bg-basil-500/15 text-basil-600" : "bg-fire-600 text-cream-50 hover:bg-fire-700"
            }`}
          >
            {alertsEnabled ? <BellRing className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
            {alertsEnabled ? "Order Alerts On" : "Enable Order Alerts"}
          </button>
          <button
            onClick={refresh}
            className="flex items-center gap-1.5 rounded-full bg-char-900/5 px-3 py-1.5 text-xs font-semibold text-char-600 hover:bg-char-900/10"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>
      {!alertsEnabled && (
        <p className="mt-2 text-xs text-char-400">
          Tap <strong>Enable Order Alerts</strong> once each time you open this page to get a sound when a new order comes in —
          phones and tablets block auto-playing sound until you do.
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 overflow-x-auto sm:grid-cols-2 xl:grid-cols-6">
        {COLUMNS.map((col) => {
          const columnOrders = visibleOrders
            .filter((o) => o.status === col.status)
            .sort((a, b) => (a.requestedTime < b.requestedTime ? -1 : 1));
          return (
            <div key={col.status} className="min-w-[260px]">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wide text-char-500">{col.label}</h2>
                <span className="rounded-full bg-char-900/5 px-2 py-0.5 text-xs font-semibold text-char-500">
                  {columnOrders.length}
                </span>
              </div>
              <div className="space-y-3">
                {columnOrders.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
                {columnOrders.length === 0 && <p className="text-xs text-char-300">No orders</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
