"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MapPin, X } from "lucide-react";
import { useBasketStore } from "@/store/basket-store";

const STORAGE_KEY = "piccolo:club-pickup-banner";

/**
 * Shown to anyone who arrives via the QR code posted inside the social
 * club — the pizza itself is collected from the trailer outside in the car
 * park, not brought to them, and that's easy to miss on a phone screen.
 * Triggered by a `?from=club` query param on the QR's target URL, then
 * remembered for the rest of the browser session (sessionStorage) so it
 * keeps showing as they move from the menu through to checkout, without
 * needing the param on every link.
 */
export function ClubPickupBanner() {
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const tableNumber = useBasketStore((s) => s.tableNumber);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem(STORAGE_KEY);
    } catch {
      // Private browsing / blocked storage — fall back to param-only, no persistence.
    }
    if (stored === "dismissed") return;

    if (searchParams.get("from") === "club" || stored === "active") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: visibility depends on sessionStorage, only readable client-side after mount.
      setVisible(true);
      try {
        sessionStorage.setItem(STORAGE_KEY, "active");
      } catch {
        // Nothing to do — the banner still shows for this page view.
      }
    }
  }, [searchParams]);

  function dismiss() {
    setVisible(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, "dismissed");
    } catch {
      // Ignore — worst case it reappears on the next page in this session.
    }
  }

  if (!visible) return null;

  return (
    <div className="flex items-center gap-3 bg-fire-500/10 px-4 py-2.5 text-sm text-fire-800 sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-1 items-center gap-2">
        <MapPin className="h-4 w-4 shrink-0 text-fire-600" />
        <span>
          {tableNumber
            ? `You're ordering from Table ${tableNumber} inside the Elm Tree Club — we'll text you the moment it's ready. Collect from our trailer in the car park outside.`
            : "Ordering from inside the Elm Tree Club? Collect your pizza from the trailer in the car park when it's ready."}
        </span>
      </div>
      <button onClick={dismiss} aria-label="Dismiss" className="shrink-0 text-fire-600 hover:text-fire-800">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
