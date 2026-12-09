"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/actions/admin-auth";
import { logWalkIn, deleteWalkIn } from "@/lib/data/walkins";
import type { OrderMethod } from "@/lib/types";

export async function logWalkInAction(input: { dateISO: string; time: string; method: OrderMethod; quantity: number }) {
  const profile = await requireStaff();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dateISO) || !/^\d{2}:\d{2}$/.test(input.time)) {
    return { error: "Invalid date or time" };
  }
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 50) {
    return { error: "Quantity must be between 1 and 50" };
  }

  const booking = await logWalkIn({ ...input, createdBy: profile.id });
  revalidatePath("/admin/orders");
  return { success: true, booking };
}

export async function deleteWalkInAction(id: string) {
  await requireStaff();
  await deleteWalkIn(id);
  revalidatePath("/admin/orders");
  return { success: true };
}
