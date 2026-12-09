import type { ModifierGroup } from "./types";

/**
 * The actual charge for each selected option in a group, after applying
 * `freeSelections` (if set): the first `freeSelections` selected options, in
 * the group's own `options` order — not the order the customer clicked them
 * in — cost nothing; any beyond that are charged their listed priceMinor.
 * Shared by the client-side basket preview and the server's authoritative
 * pricing so the two can never disagree on a total.
 */
export function priceSelectedOptions(
  group: Pick<ModifierGroup, "options" | "freeSelections">,
  selectedOptionIds: string[]
): { optionId: string; priceMinor: number }[] {
  const freeSelections = group.freeSelections ?? 0;
  const selectedInCanonicalOrder = group.options.filter((o) => selectedOptionIds.includes(o.id));
  const freeIds = new Set(selectedInCanonicalOrder.slice(0, freeSelections).map((o) => o.id));

  // Returned in the caller's original order, not canonical order, so a
  // line's modifier list still reads in the order the customer picked them.
  return selectedOptionIds.map((optionId) => {
    const option = group.options.find((o) => o.id === optionId);
    const priceMinor = option ? (freeIds.has(optionId) ? 0 : option.priceMinor) : 0;
    return { optionId, priceMinor };
  });
}
