import "server-only";
import { randomUUID } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { memoryWalkIns } from "@/lib/data/memory-store";
import type { OrderMethod, WalkInBooking } from "@/lib/types";
import type { WalkInBookingRow } from "@/lib/supabase/database.types";

function fromRow(row: WalkInBookingRow): WalkInBooking {
  return {
    id: row.id,
    dateISO: row.date_iso,
    time: row.time,
    method: row.method as OrderMethod,
    quantity: row.quantity,
    createdAt: row.created_at,
  };
}

/** Logs a walk-in against a slot so it holds capacity the same way a matching online order would — see getBookedCounts. */
export async function logWalkIn(input: { dateISO: string; time: string; method: OrderMethod; quantity: number; createdBy?: string }): Promise<WalkInBooking> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    const booking: WalkInBooking = {
      id: randomUUID(),
      dateISO: input.dateISO,
      time: input.time,
      method: input.method,
      quantity: input.quantity,
      createdAt: new Date().toISOString(),
    };
    memoryWalkIns.set(booking.id, booking);
    return booking;
  }

  const { data, error } = await supabase
    .from("walk_in_bookings")
    .insert({
      date_iso: input.dateISO,
      time: input.time,
      method: input.method,
      quantity: input.quantity,
      created_by: input.createdBy ?? null,
    })
    .select()
    .single();
  if (error || !data) throw new Error(error?.message ?? "Failed to log walk-in");
  return fromRow(data as WalkInBookingRow);
}

export async function deleteWalkIn(id: string): Promise<void> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    memoryWalkIns.delete(id);
    return;
  }
  await supabase.from("walk_in_bookings").delete().eq("id", id);
}

/** Today's logged walk-ins, newest first — for the admin board's review/undo list. */
export async function listWalkIns(dateISO: string): Promise<WalkInBooking[]> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return [...memoryWalkIns.values()]
      .filter((w) => w.dateISO === dateISO)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  const { data, error } = await supabase
    .from("walk_in_bookings")
    .select("*")
    .eq("date_iso", dateISO)
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return (data as WalkInBookingRow[]).map(fromRow);
}

/** Per-slot walk-in quantities for a date+method, keyed by "HH:mm" — merged into getBookedCounts. */
export async function getWalkInCounts(dateISO: string, method: OrderMethod): Promise<Record<string, number>> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    const counts: Record<string, number> = {};
    for (const w of memoryWalkIns.values()) {
      if (w.dateISO !== dateISO || w.method !== method) continue;
      counts[w.time] = (counts[w.time] ?? 0) + w.quantity;
    }
    return counts;
  }

  const { data, error } = await supabase
    .from("walk_in_bookings")
    .select("time, quantity")
    .eq("date_iso", dateISO)
    .eq("method", method);
  if (error || !data) return {};

  const counts: Record<string, number> = {};
  for (const row of data as { time: string; quantity: number }[]) {
    counts[row.time] = (counts[row.time] ?? 0) + row.quantity;
  }
  return counts;
}
