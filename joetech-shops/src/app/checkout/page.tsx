import { Suspense } from "react";
import CheckoutPageClient from "./CheckoutPageClient";

// Static shell: the product id is read in the browser (see
// CheckoutPageClient), so this route costs zero Netlify function
// invocations. CheckoutForm itself is unchanged.
export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-gradient-to-b from-blue-50 via-white to-white px-4 py-16">
          <p className="mx-auto max-w-lg text-center text-slate-600">
            Loading checkout…
          </p>
        </div>
      }
    >
      <CheckoutPageClient />
    </Suspense>
  );
}
