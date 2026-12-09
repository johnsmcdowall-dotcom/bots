import { beforeEach, describe, expect, it } from "vitest";
import { useBasketStore } from "./basket-store";

function resetStore() {
  useBasketStore.setState({
    lines: [],
    method: "collection",
    timing: "asap",
    scheduledDate: null,
    scheduledTime: null,
    promoCode: "",
    checkoutAttemptId: null,
  });
}

describe("basket store checkoutAttemptId", () => {
  beforeEach(resetStore);

  it("stays stable across repeated calls when nothing changes (so a page refresh mid-checkout resubmits as the same attempt)", () => {
    const id = useBasketStore.getState().ensureCheckoutAttemptId();
    expect(useBasketStore.getState().ensureCheckoutAttemptId()).toBe(id);
  });

  it("is invalidated by editing the basket after an earlier checkout attempt, so a stale abandoned order is never reused", () => {
    useBasketStore
      .getState()
      .addLine({ productId: "p-big", name: "Big Order", imageUrl: "", basePriceMinor: 3200, quantity: 1, modifiers: [] });
    const firstAttemptId = useBasketStore.getState().ensureCheckoutAttemptId();

    // Customer goes back, clears the basket, and adds a single cheaper item.
    useBasketStore.getState().removeLine(useBasketStore.getState().lines[0].lineId);
    useBasketStore
      .getState()
      .addLine({ productId: "p-small", name: "Small Order", imageUrl: "", basePriceMinor: 1300, quantity: 1, modifiers: [] });

    const secondAttemptId = useBasketStore.getState().ensureCheckoutAttemptId();
    expect(secondAttemptId).not.toBe(firstAttemptId);
  });

  it("is invalidated by changing method, timing, schedule or promo code", () => {
    const mutators: Array<() => void> = [
      () => useBasketStore.getState().setMethod("delivery"),
      () => useBasketStore.getState().setTiming("scheduled"),
      () => useBasketStore.getState().setSchedule("2026-12-10", "18:00"),
      () => useBasketStore.getState().setPromoCode("SAVE10"),
    ];

    for (const mutate of mutators) {
      resetStore();
      const before = useBasketStore.getState().ensureCheckoutAttemptId();
      mutate();
      const after = useBasketStore.getState().ensureCheckoutAttemptId();
      expect(after).not.toBe(before);
    }
  });

  it("is cleared by clear()", () => {
    useBasketStore.getState().ensureCheckoutAttemptId();
    useBasketStore.getState().clear();
    expect(useBasketStore.getState().checkoutAttemptId).toBeNull();
  });
});
