import { describe, expect, it } from "vitest";
import { createPendingOrder, getBookedCounts } from "./data/orders";
import { logWalkIn } from "./data/walkins";
import { generateSlots } from "./slots";
import { londonDateISO, londonWallTimeToUTC } from "./timezone";

const dateISO = londonDateISO(new Date(Date.now() + 2 * 24 * 60 * 60_000)); // safely in the future, clear of "earliest ASAP slot" cutoffs
const TIME = "18:00";

async function makeOnlineOrder(idempotencyKey: string) {
  await createPendingOrder({
    method: "collection",
    timing: "scheduled",
    requestedTime: londonWallTimeToUTC(dateISO, TIME).toISOString(),
    customer: { firstName: "Walk", lastName: "In", phone: "07700900111", email: `walkin-${idempotencyKey}@example.com` },
    items: [{ productId: "p-margherita", name: "Margherita", unitPriceMinor: 1000, quantity: 1, lineTotalMinor: 1000, modifiers: [] }],
    subtotalMinor: 1000,
    deliveryFeeMinor: 0,
    discountMinor: 0,
    totalMinor: 1000,
    paymentMethod: "cash",
    idempotencyKey,
  });
}

describe("walk-ins hold the same slot capacity an online order would", () => {
  it("counts a logged walk-in alongside online orders for the same slot", async () => {
    await makeOnlineOrder(`walkin-test-${dateISO}-a`);
    await logWalkIn({ dateISO, time: TIME, method: "collection", quantity: 1 });

    const counts = await getBookedCounts(dateISO, "collection");
    expect(counts[TIME]).toBe(2);
  });

  it("makes generateSlots report the slot unavailable once walk-ins fill the remaining capacity", async () => {
    await makeOnlineOrder(`walkin-test-${dateISO}-b`);
    await logWalkIn({ dateISO, time: TIME, method: "collection", quantity: 1 });

    const bookedCounts = await getBookedCounts(dateISO, "collection");
    const slots = generateSlots({
      dateISO,
      method: "collection",
      weeklyHours: { 0: { isOpen: true, openTime: "11:00", closeTime: "21:00" }, 1: { isOpen: true, openTime: "11:00", closeTime: "21:00" }, 2: { isOpen: true, openTime: "11:00", closeTime: "21:00" }, 3: { isOpen: true, openTime: "11:00", closeTime: "21:00" }, 4: { isOpen: true, openTime: "11:00", closeTime: "21:00" }, 5: { isOpen: true, openTime: "11:00", closeTime: "21:00" }, 6: { isOpen: true, openTime: "11:00", closeTime: "21:00" } },
      specialHours: [],
      business: { slotIntervalMinutes: 15, minPrepMinutes: 10, ordersPerSlot: 2, deliveryOrdersPerSlot: 2, currentWaitMinutes: 0 },
      bookedCounts,
    });

    const slot = slots.find((s) => s.time === TIME);
    expect(slot?.available).toBe(false);
    expect(slot?.remaining).toBe(0);
  });
});
