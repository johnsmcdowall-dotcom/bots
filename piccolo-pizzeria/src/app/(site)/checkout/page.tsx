import type { Metadata } from "next";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";
import { getBusinessSettings } from "@/lib/data/business";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const business = await getBusinessSettings();
  return <CheckoutFlow business={business} />;
}
