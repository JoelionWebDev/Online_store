import { Suspense } from "react";
import SuccessClient from "./SuccessClient";

// Static shell: the Paystack reference is read in the browser (see
// SuccessClient), so this route costs zero Netlify function invocations.
export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <p className="text-slate-600">Loading…</p>
        </div>
      }
    >
      <SuccessClient />
    </Suspense>
  );
}
