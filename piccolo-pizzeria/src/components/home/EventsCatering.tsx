import Link from "next/link";
import { ArrowRight, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TricolorRule } from "@/components/brand/TricolorRule";

export function EventsCatering() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="texture-grain rounded-3xl bg-char-900 p-6 text-center text-cream-50 sm:p-10 lg:p-14">
        <PartyPopper className="mx-auto h-7 w-7 text-fire-400" />
        <h2 className="mt-4 font-display text-4xl uppercase tracking-tight sm:text-5xl">
          We Cater For Events
        </h2>
        <TricolorRule className="mx-auto mt-4" />
        <p className="mx-auto mt-6 max-w-xl text-balance leading-relaxed text-cream-100/80">
          Weddings, corporate events, parties, festivals — and everything in between. We bring the
          oven to you and cook fresh, right there in front of your guests.
        </p>
        <Button asChild size="lg" variant="accent" className="mt-7">
          <Link href="/contact">
            Enquire About Your Event <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
