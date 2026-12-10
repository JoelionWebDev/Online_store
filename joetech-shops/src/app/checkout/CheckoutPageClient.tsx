"use client";

import { useSearchParams } from "next/navigation";
import CheckoutForm from "./CheckoutForm";

// Reads the product id from the URL in the browser and passes it to the
// existing CheckoutForm. Rendered inside <Suspense> by the static shell.
export default function CheckoutPageClient() {
  const searchParams = useSearchParams();
  const product = searchParams.get("product") ?? "";
  return <CheckoutForm productId={product} />;
}
