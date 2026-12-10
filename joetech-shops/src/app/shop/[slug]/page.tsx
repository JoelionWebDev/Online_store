import { Suspense } from "react";
import ShopDetailClient from "./ShopDetailClient";

// Static shell: the shop slug is read in the browser (see ShopDetailClient),
// so this route costs zero Netlify function invocations.
export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="text-center text-slate-600">Loading shop…</p>
        </div>
      }
    >
      <ShopDetailClient />
    </Suspense>
  );
}
