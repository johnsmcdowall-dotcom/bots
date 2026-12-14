"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useBasketStore } from "@/store/basket-store";

const TABLE_NUMBER_PATTERN = /^(0[1-9]|[12][0-9]|30)$/;

/**
 * Renders nothing — just watches for a `?table=NN` query param (the QR
 * codes printed for the Elm Tree Social Club point here, e.g.
 * `/menu?table=07&from=club`) and remembers the table number in the basket
 * store for the rest of the session, the same way `from=club` is
 * remembered by ClubPickupBanner. Deliberately one-way: there is no UI
 * anywhere for a customer to type or change a table number themselves —
 * it only ever changes by scanning a (possibly different) table's code —
 * and an invalid/out-of-range value is silently ignored rather than wiping
 * out whatever table number a customer already had.
 */
export function TableNumberCapture() {
  const searchParams = useSearchParams();
  const setTableNumber = useBasketStore((s) => s.setTableNumber);

  useEffect(() => {
    const raw = searchParams.get("table");
    if (raw && TABLE_NUMBER_PATTERN.test(raw)) setTableNumber(raw);
  }, [searchParams, setTableNumber]);

  return null;
}
