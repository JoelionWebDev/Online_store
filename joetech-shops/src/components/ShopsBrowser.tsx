"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ShopCard } from "@/components/Cards";
import { ShopsNearYou } from "@/components/Location";
import { getShopsBrowser, PAGE_SIZE } from "@/lib/shops-browser";
import { NIGERIAN_STATES } from "@/lib/states";
import type { Shop } from "@/lib/types";

// Client-side shop list for the homepage. Fetches shops in the browser via
// the anon-key client (RLS-enforced), so the homepage costs zero Netlify
// function invocations. Reads ?page= / ?state= on load so shared filtered
// links still land on the right view; pagination and the state filter update
// the URL in place (no reload).

function ShopsBrowserInner() {
  const searchParams = useSearchParams();
  const initialPage = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const initialState = searchParams.get("state") ?? "";

  const [shops, setShops] = useState<Shop[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(initialPage);
  const [stateFilter, setStateFilter] = useState(initialState);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (p: number, state: string) => {
    setLoading(true);
    setFailed(false);
    try {
      const result = await getShopsBrowser(p, state || undefined);
      setShops(result.shops);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page, stateFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, stateFilter]);

  function syncUrl(p: number, state: string) {
    const params = new URLSearchParams();
    if (p > 1) params.set("page", String(p));
    if (state) params.set("state", state);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `/?${query}` : "/");
  }

  function goToPage(p: number) {
    setPage(p);
    syncUrl(p, stateFilter);
  }

  function pickState(value: string) {
    setStateFilter(value);
    setPage(1);
    syncUrl(1, value);
  }

  return (
    <>
      {/* Shops in your state (client-side, from the saved state) */}
      <ShopsNearYou shops={shops} />

      {/* All shops */}
      <section id="shops" className="mx-auto max-w-6xl px-4 pt-12">
        <p className="text-xs font-black tracking-[0.18em] text-[#2563eb]">
          FEATURED SHOPS
        </p>
        <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Shops on the marketplace
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-slate-600">
            {loading
              ? "Loading shops…"
              : `${total} shop${total === 1 ? "" : "s"} on the marketplace — every one owned by a registered seller.`}
          </p>
          <label className="ml-auto flex items-center gap-2 text-sm font-semibold text-slate-700">
            Filter by state
            <select
              value={stateFilter}
              onChange={(e) => pickState(e.target.value)}
              className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm transition focus:border-[#2563eb] focus:outline-none focus:ring-4 focus:ring-blue-100"
            >
              <option value="">All states</option>
              {NIGERIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>

        {failed ? (
          <div className="mt-6 rounded-[1.5rem] border border-dashed border-blue-200 bg-gradient-to-br from-blue-50 to-white p-8 text-center shadow-card">
            <p className="font-display text-lg font-extrabold text-slate-900">
              Couldn&apos;t load shops, try again.
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              The shop list could not be loaded. Check your connection and try
              again.
            </p>
            <button
              type="button"
              onClick={() => load(page, stateFilter)}
              className="mt-5 inline-block rounded-full bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-6 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5"
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                aria-hidden
                className="h-72 animate-pulse rounded-[1.5rem] bg-blue-50 ring-1 ring-blue-100"
              />
            ))}
          </div>
        ) : shops.length === 0 ? (
          <div className="mt-6 rounded-[1.5rem] border border-dashed border-blue-200 bg-gradient-to-br from-blue-50 to-white p-8 text-center shadow-card">
            <p className="font-display text-lg font-extrabold text-slate-900">
              No shops here yet.
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Be the first seller in this marketplace — open your free shop
              today.
            </p>
            <Link
              href="/auth/signup"
              className="mt-5 inline-block rounded-full bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-6 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5"
            >
              Open a free shop
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </div>
        )}

        {/* Pagination — 12 shops per page max, never load everything at once */}
        {!loading && !failed && totalPages > 1 && (
          <nav className="mt-10 flex items-center justify-center gap-2 text-sm font-bold">
            {page > 1 && (
              <button
                type="button"
                onClick={() => goToPage(page - 1)}
                className="rounded-full border border-slate-300 bg-white px-5 py-2.5 shadow-sm transition hover:border-[#2563eb] hover:text-[#2563eb]"
              >
                ← Previous
              </button>
            )}
            <span className="rounded-full bg-blue-50 px-4 py-2.5 text-[#2563eb] ring-1 ring-blue-100">
              Page {page} of {totalPages}
            </span>
            {page < totalPages && (
              <button
                type="button"
                onClick={() => goToPage(page + 1)}
                className="rounded-full border border-slate-300 bg-white px-5 py-2.5 shadow-sm transition hover:border-[#2563eb] hover:text-[#2563eb]"
              >
                Next →
              </button>
            )}
          </nav>
        )}
        {!loading && !failed && (
          <p className="mt-4 text-center text-xs text-slate-400">
            Showing page {page} ({shops.length} of {total} shops, {PAGE_SIZE}{" "}
            per page)
          </p>
        )}
      </section>
    </>
  );
}

export default function ShopsBrowser() {
  return (
    <Suspense
      fallback={
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <p className="text-slate-600">Loading shops…</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                aria-hidden
                className="h-72 animate-pulse rounded-[1.5rem] bg-blue-50 ring-1 ring-blue-100"
              />
            ))}
          </div>
        </section>
      }
    >
      <ShopsBrowserInner />
    </Suspense>
  );
}
