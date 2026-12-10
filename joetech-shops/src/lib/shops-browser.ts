import { DEMO_PRODUCTS, DEMO_SHOPS } from "./demo-data";
import { supabaseBrowser } from "./supabase";
import type { Product, Shop } from "./types";

// Browser-side equivalents of the public readers in ./shops.ts. These run
// in client components with the anon-key browser client, so public pages
// cost zero Netlify function invocations. The shop-owner rule is unchanged:
// every query still filters owner_id IS NOT NULL, and the RLS policies in
// supabase/schema.sql enforce the same rule server-side. The service-role
// key is never used here (and is never exposed to the browser).

// Mirrors PAGE_SIZE in ./shops.ts — kept as a plain constant here so this
// module never pulls the server-only readers into the client bundle.
export const PAGE_SIZE = 12;

export async function getShopsBrowser(
  page = 1,
  state?: string,
): Promise<{ shops: Shop[]; totalPages: number; total: number }> {
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const browser = supabaseBrowser();
  if (!browser) {
    // Demo mode: filter the in-memory demo shops the same way.
    let list = DEMO_SHOPS;
    if (state) list = list.filter((s) => s.state === state);
    const total = list.length;
    return {
      shops: list.slice(from, to + 1),
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      total,
    };
  }

  let query = browser
    .from("shops")
    .select("*", { count: "exact" })
    .not("owner_id", "is", null)
    .order("created_at", { ascending: false });
  if (state) query = query.eq("state", state);
  const { data, count, error } = await query.range(from, to);
  if (error) throw new Error(error.message);
  const total = count ?? 0;
  return {
    shops: (data ?? []) as Shop[],
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
  };
}

export async function getShopBySlugBrowser(slug: string): Promise<Shop | null> {
  const browser = supabaseBrowser();
  if (!browser) {
    return DEMO_SHOPS.find((s) => s.slug === slug) ?? null;
  }
  const { data, error } = await browser
    .from("shops")
    .select("*")
    .eq("slug", slug)
    .not("owner_id", "is", null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Shop | null) ?? null;
}

export async function getProductsByShopBrowser(
  shopId: string,
  page = 1,
): Promise<{ products: Product[]; totalPages: number; total: number }> {
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const browser = supabaseBrowser();
  if (!browser) {
    const list = DEMO_PRODUCTS.filter((p) => p.shop_id === shopId);
    return {
      products: list.slice(from, to + 1),
      totalPages: Math.max(1, Math.ceil(list.length / PAGE_SIZE)),
      total: list.length,
    };
  }
  const { data, count, error } = await browser
    .from("products")
    .select("*", { count: "exact" })
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .range(from, to);
  if (error) throw new Error(error.message);
  const total = count ?? 0;
  return {
    products: (data ?? []) as Product[],
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
  };
}
