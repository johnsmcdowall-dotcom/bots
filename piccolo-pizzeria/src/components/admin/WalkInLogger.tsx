"use client";

import { useState, useTransition } from "react";
import { Minus, Plus, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import { logWalkInAction, deleteWalkInAction } from "@/lib/actions/walkins";
import { londonDateISO } from "@/lib/timezone";
import type { WalkInBooking } from "@/lib/types";

/** Rounds up to the next bookable slot time, same granularity the online slot picker uses. */
function nextSlotTime(intervalMinutes: number): string {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const rounded = Math.ceil(mins / intervalMinutes) * intervalMinutes;
  const h = Math.floor(rounded / 60) % 24;
  const m = rounded % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Walk-in customers never touch online checkout, so they never consume a
 * time slot's capacity on their own — without this, the oven's real
 * throughput could be overcommitted purely by online orders filling every
 * slot while walk-ins keep arriving on top. Logging one here holds the same
 * capacity a matching online order would (see getBookedCounts).
 */
export function WalkInLogger({ initialWalkIns, slotIntervalMinutes }: { initialWalkIns: WalkInBooking[]; slotIntervalMinutes: number }) {
  const [walkIns, setWalkIns] = useState(initialWalkIns);
  const [time, setTime] = useState(() => nextSlotTime(slotIntervalMinutes));
  const [quantity, setQuantity] = useState(1);
  const [isPending, startTransition] = useTransition();

  function logWalkIn() {
    startTransition(async () => {
      const res = await logWalkInAction({ dateISO: londonDateISO(), time, method: "collection", quantity });
      if (res.error || !res.booking) {
        toast.error(res.error ?? "Couldn't log that walk-in");
        return;
      }
      setWalkIns((prev) => [res.booking!, ...prev]);
      setQuantity(1);
      setTime(nextSlotTime(slotIntervalMinutes));
      toast.success(`Logged ${res.booking.quantity} walk-in for ${res.booking.time}`);
    });
  }

  function removeWalkIn(id: string) {
    const previous = walkIns;
    setWalkIns((prev) => prev.filter((w) => w.id !== id));
    startTransition(async () => {
      try {
        await deleteWalkInAction(id);
      } catch {
        toast.error("Couldn't remove that walk-in");
        setWalkIns(previous);
      }
    });
  }

  const totalLogged = walkIns.reduce((sum, w) => sum + w.quantity, 0);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="flex items-center gap-1.5 rounded-full bg-char-900/5 px-3 py-1.5 text-xs font-semibold text-char-600 hover:bg-char-900/10">
          <UserRound className="h-3.5 w-3.5" />
          Log Walk-in{totalLogged > 0 ? ` (${totalLogged} today)` : ""}
        </button>
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Log a Walk-in</SheetTitle>
          <SheetDescription>
            Holds a slot the same way an online order would, so the oven never gets overbooked between online and in-person customers.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-5 py-5 sm:px-6">
          <div className="flex items-end gap-3">
            <label className="flex-1 text-sm">
              <span className="mb-1.5 block font-semibold text-char-700">Slot time</span>
              <Input type="time" step={slotIntervalMinutes * 60} value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
            <div className="text-sm">
              <span className="mb-1.5 block font-semibold text-char-700">Quantity</span>
              <div className="flex items-center rounded-full border border-char-200">
                <Button size="icon" variant="ghost" className="h-12 w-12" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} aria-label="Decrease quantity">
                  <Minus className="h-3.5 w-3.5" />
                </Button>
                <span className="w-8 text-center font-semibold tabular-nums text-char-800">{quantity}</span>
                <Button size="icon" variant="ghost" className="h-12 w-12" onClick={() => setQuantity((q) => Math.min(50, q + 1))} disabled={quantity >= 50} aria-label="Increase quantity">
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>

          <Button size="lg" variant="accent" className="w-full" onClick={logWalkIn} disabled={isPending}>
            Log Walk-in
          </Button>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-char-400">Today&apos;s Walk-ins</p>
            {walkIns.length === 0 ? (
              <p className="text-sm text-char-400">None logged yet today.</p>
            ) : (
              <ul className="space-y-2">
                {walkIns.map((w) => (
                  <li key={w.id} className="flex items-center justify-between rounded-xl bg-char-900/5 px-3 py-2 text-sm">
                    <span className="font-semibold text-char-800">
                      {w.time} <span className="font-normal text-char-500">× {w.quantity}</span>
                    </span>
                    <button onClick={() => removeWalkIn(w.id)} className="text-char-400 hover:text-fire-600" aria-label="Remove">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <SheetClose asChild>
            <Button variant="outline" className="w-full">
              Done
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
