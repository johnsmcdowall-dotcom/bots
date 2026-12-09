import { describe, expect, it } from "vitest";
import { priceSelectedOptions } from "./modifiers";
import type { ModifierGroup } from "./types";

const toppings: ModifierGroup = {
  id: "mg-toppings",
  name: "Choose Your Toppings",
  required: false,
  minSelect: 0,
  maxSelect: 6,
  freeSelections: 4,
  options: [
    { id: "o1", name: "Mozzarella", priceMinor: 100 },
    { id: "o2", name: "Honey", priceMinor: 100 },
    { id: "o3", name: "Jalapeños", priceMinor: 100 },
    { id: "o4", name: "Crispy Onions", priceMinor: 100 },
    { id: "o5", name: "Pickled Onion", priceMinor: 100 },
    { id: "o6", name: "Chorizo", priceMinor: 100 },
  ],
};

const plainExtras: ModifierGroup = {
  id: "mg-extras",
  name: "Extra Toppings",
  required: false,
  minSelect: 0,
  maxSelect: 6,
  options: toppings.options,
};

describe("priceSelectedOptions", () => {
  it("charges nothing for selections at or under the free allowance", () => {
    const priced = priceSelectedOptions(toppings, ["o1", "o2", "o3", "o4"]);
    expect(priced.every((p) => p.priceMinor === 0)).toBe(true);
  });

  it("charges only the selections beyond the free allowance", () => {
    const priced = priceSelectedOptions(toppings, ["o1", "o2", "o3", "o4", "o5", "o6"]);
    const total = priced.reduce((sum, p) => sum + p.priceMinor, 0);
    expect(total).toBe(200);
  });

  it("waives the free allowance by the group's own option order, not click order", () => {
    // Clicked in reverse order — o6 first, o1 last — but the result must be
    // identical to selecting them in canonical order: still only the 5th
    // and 6th (by canonical position) are charged.
    const priced = priceSelectedOptions(toppings, ["o6", "o5", "o4", "o3", "o2", "o1"]);
    const total = priced.reduce((sum, p) => sum + p.priceMinor, 0);
    expect(total).toBe(200);
  });

  it("behaves as plain per-option pricing when freeSelections is unset", () => {
    const priced = priceSelectedOptions(plainExtras, ["o1", "o2"]);
    expect(priced.map((p) => p.priceMinor)).toEqual([100, 100]);
  });

  it("preserves the caller's selection order in the returned list", () => {
    const priced = priceSelectedOptions(toppings, ["o3", "o1"]);
    expect(priced.map((p) => p.optionId)).toEqual(["o3", "o1"]);
  });
});
