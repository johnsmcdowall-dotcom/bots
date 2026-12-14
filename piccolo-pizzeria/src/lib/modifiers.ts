import type { ModifierGroup } from "./types";

/**
 * The actual charge for each selected option in a group, after applying
 * `freeSelections` (if set): the `freeSelections` cheapest selected options
 * cost nothing (ties broken by the group's own `options` order) — any
 * beyond that are charged their listed priceMinor. Pricing this way, rather
 * than by the customer's click order or the group's display order, means
 * reordering `options` for display (e.g. listing meats first) never changes
 * which toppings end up free. Shared by the client-side basket preview and
 * the server's authoritative pricing so the two can never disagree on a total.
 */
export function priceSelectedOptions(
  group: Pick<ModifierGroup, "options" | "freeSelections">,
  selectedOptionIds: string[]
): { optionId: string; priceMinor: number }[] {
  const freeSelections = group.freeSelections ?? 0;
  const selectedInCanonicalOrder = group.options.filter((o) => selectedOptionIds.includes(o.id));
  const selectedByPriceThenCanonicalOrder = [...selectedInCanonicalOrder].sort((a, b) => a.priceMinor - b.priceMinor);
  const freeIds = new Set(selectedByPriceThenCanonicalOrder.slice(0, freeSelections).map((o) => o.id));

  // Returned in the caller's original order, not canonical order, so a
  // line's modifier list still reads in the order the customer picked them.
  return selectedOptionIds.map((optionId) => {
    const option = group.options.find((o) => o.id === optionId);
    const priceMinor = option ? (freeIds.has(optionId) ? 0 : option.priceMinor) : 0;
    return { optionId, priceMinor };
  });
}
