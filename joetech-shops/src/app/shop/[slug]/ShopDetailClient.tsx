"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  getProductsByShopBrowser,
  getShopBySlugBrowser,
  PAGE_SIZE,
} from "@/lib/shops-browser";
import { isConfigured } from "@/lib/supabase";
import { ProductCard, StateBadge } from "@/components/Cards";
import type { Product, Shop } from "@/lib/types";

// Client-side shop detail. Reads the slug from the URL and fetches the shop
// + its products in the browser via the anon-key client (RLS-enforced), so
// this route costs zero Netlify function invocations. Markup is unchanged
// from the previous server-rendered version; only the data source moved.

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm4.6 12.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4 0-.5.1-.7l.4-.5c.1-.2.1-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.9 2.9 4.5 4 .6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3Z" />
    </svg>
  );
}

const SAFE_TIPS = [
  "Chat the seller on WhatsApp before you pay.",
  "Pay securely with Paystack and keep your receipt.",
  "Confirm stock and delivery with the seller first.",
];

export default function ShopDetailClient() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";

  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loadingShop, setLoadingShop] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [notFoundShop, setNotFoundShop] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setPage(1);
    setNotFoundShop(false);
    setFailed(false);
    setLoadingShop(true);
    (async () => {
      try {
        const found = await getShopBySlugBrowser(slug);
        if (!found) {
          setNotFoundShop(true);
          return;
        }
        setShop(found);
      } catch {
        setFailed(true);
      } finally {
        setLoadingShop(false);
      }
    })();
  }, [slug]);

  useEffect(() => {
    if (!shop) return;
    setLoadingProducts(true);
    (async () => {
      try {
        const result = await getProductsByShopBrowser(shop.id, page);
        setProducts(result.products);
        setTotal(result.total);
        setTotalPages(result.totalPages);
      } catch {
        setFailed(true);
      } finally {
        setLoadingProducts(false);
      }
    })();
  }, [shop, page]);

  function goToPage(p: number) {
    setPage(p);
    const query = p > 1 ? `?page=${p}` : "";
    window.history.replaceState(null, "", `/shop/${slug}${query}`);
  }

  if (loadingShop) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <p className="text-center text-slate-600">Loading shop…</p>
        <div
          aria-hidden
          className="mx-auto mt-8 h-72 max-w-6xl animate-pulse rounded-[1.5rem] bg-blue-50 ring-1 ring-blue-100"
        />
      </div>
    );
  }

  if (failed) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
          Couldn&apos;t load this shop, try again.
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The shop could not be loaded. Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-block rounded-full bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-6 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5"
        >
          Try again
        </button>
      </div>
    );
  }

  if (notFoundShop || !shop) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
          Shop not found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          This shop does not exist or is no longer listed.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-6 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5"
        >
          Back to the marketplace
        </Link>
      </div>
    );
  }

  const whatsappHref = shop.whatsapp_number
    ? `https://wa.me/${shop.whatsapp_number}?text=${encodeURIComponent(
        `Hello ${shop.name}, I have a question about your shop.`,
      )}`
    : undefined;
  const coverSrc =
    shop.logo_url ?? `https://picsum.photos/seed/${shop.slug}/1200/500`;

  return (
    <div>
      {!isConfigured && shop.is_demo && (
        <div className="bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 px-4 py-2.5 text-center text-sm font-bold text-amber-950 shadow-sm">
          Demo shop — sample products only. Connect Supabase to list real shops.
        </div>
      )}

      {/* Shop banner */}
      <section className="relative overflow-hidden bg-[#172554]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverSrc}
          alt=""
          aria-hidden
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-[#172554] via-[#172554]/55 to-[#172554]/10"
        />
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-end gap-5 px-4 pb-8 pt-16 sm:pt-24">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={shop.logo_url ?? `https://picsum.photos/seed/${shop.slug}/200/200`}
            alt={shop.name}
            loading="lazy"
            className="h-20 w-20 shrink-0 rounded-2xl border-4 border-white object-cover shadow-xl sm:h-24 sm:w-24"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {shop.name}
              </h1>
              {shop.is_demo && (
                <span className="rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-black tracking-wide text-amber-950 shadow">
                  DEMO
                </span>
              )}
            </div>
            {shop.description && (
              <p className="mt-2 max-w-2xl leading-relaxed text-blue-100/90">
                {shop.description}
              </p>
            )}
            <div className="mt-3">
              <StateBadge state={shop.state} city={shop.city} dark />
            </div>
          </div>
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-2 rounded-full bg-[#25d366] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/40 transition hover:-translate-y-0.5 hover:bg-[#1da851] sm:inline-flex"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Chat on WhatsApp
            </a>
          )}
        </div>
      </section>

      {/* Products + sticky seller card */}
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
              Products ({total})
            </h2>
            <p className="text-sm text-slate-500">
              Prices in naira · Pay securely with Paystack
            </p>
          </div>
          {loadingProducts ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  aria-hidden
                  className="h-72 animate-pulse rounded-[1.5rem] bg-blue-50 ring-1 ring-blue-100"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="mt-6 rounded-[1.5rem] border border-dashed border-blue-200 bg-gradient-to-br from-blue-50 to-white p-8 text-center shadow-card">
              <p className="font-display text-lg font-extrabold text-slate-900">
                This shop has no products listed yet.
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                Check back soon — or chat the seller on WhatsApp to ask what
                is available.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} shop={shop} />
              ))}
            </div>
          )}
          {totalPages > 1 && (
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
          {!loadingProducts && (
            <p className="mt-4 text-center text-xs text-slate-400">
              Showing page {page} ({products.length} of {total} products,{" "}
              {PAGE_SIZE} per page)
            </p>
          )}
        </section>

        {/* Sticky seller card */}
        <aside className="h-fit space-y-5 lg:sticky lg:top-24">
          <div className="rounded-[1.5rem] border border-blue-100 bg-white p-6 shadow-card">
            <p className="text-xs font-black tracking-[0.18em] text-[#2563eb]">
              ABOUT THIS SELLER
            </p>
            <h3 className="mt-2 font-display text-lg font-extrabold text-slate-900">
              {shop.name}
            </h3>
            <div className="mt-3">
              <StateBadge state={shop.state} city={shop.city} />
            </div>
            {shop.description && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {shop.description}
              </p>
            )}
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex items-center justify-center gap-2 rounded-full bg-[#25d366] px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:bg-[#1da851]"
              >
                <WhatsAppIcon className="h-4 w-4" />
                Chat the seller on WhatsApp
              </a>
            ) : (
              <p className="mt-5 rounded-full bg-slate-100 px-5 py-3 text-center text-sm font-bold text-slate-500">
                WhatsApp not set for this shop
              </p>
            )}
            <p className="mt-3 text-center text-xs leading-relaxed text-slate-500">
              Every shop here belongs to a registered seller — products only go
              live after the owner creates an account.
            </p>
          </div>

          <div className="rounded-[1.5rem] border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-white p-6 shadow-card">
            <h3 className="font-display text-base font-extrabold text-slate-900">
              Shop with confidence
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600">
              {SAFE_TIPS.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1e40af] via-[#2563eb] to-[#38bdf8] p-6 text-white shadow-glow">
            <div aria-hidden className="absolute inset-0 bg-dots opacity-60" />
            <div className="relative">
              <h3 className="font-display text-lg font-extrabold">
                Sell here too?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-blue-100">
                Open your own free shop and start taking orders today. No card
                required.
              </p>
              <Link
                href="/auth/signup"
                className="mt-4 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-black text-[#1d4ed8] shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50"
              >
                Open a free shop →
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
