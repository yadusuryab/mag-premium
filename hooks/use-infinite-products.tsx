"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/queries/product";
import type { FilterOptions } from "@/components/product/filters";

export const PAGE_SIZE = 12;
const MAX_RESTORE_PAGES = 8; // most pages reloaded from a ?page= link
const AUTO_EVERY = 3; // every 3rd page waits for a tap, so the footer stays reachable
const CACHE_MS = 10 * 60 * 1000;

type Status = "loading" | "more" | "idle" | "error" | "moreError";

interface State {
  key: string;
  products: Product[];
  pages: number;
  total: number;
  hasNext: boolean;
  status: Status;
  options: FilterOptions;
}

interface Facets {
  sizes?: string[] | null;
  colors?: string[] | null;
  features?: string[] | null;
  brand?: string | { name?: string; slug?: string } | null;
}

// Lives in memory across client-side navigation (list → product → back)
let cache: (State & { at: number; scrollY: number }) | null = null;
let cameBack = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => (cameBack = true));
}

/** Call when the shopper clicks something on the list, before leaving it. */
export function rememberScroll() {
  cameBack = false;
  if (cache) cache.scrollY = window.scrollY;
}

const uniq = (a: string[], b?: string[] | null) =>
  Array.from(new Set([...a, ...(b ?? [])])).sort();

function addOptions(prev: FilterOptions, items: Product[]): FilterOptions {
  let { sizes, colors, features } = prev;
  const brands = new Map(prev.brands.map((b) => [b.slug, b]));
  for (const item of items) {
    const f = item as unknown as Facets;
    sizes = uniq(sizes, f.sizes);
    colors = uniq(colors, f.colors);
    features = uniq(features, f.features);
    const brand = typeof f.brand === "object" ? f.brand : null;
    const slug =
      typeof f.brand === "string" ? f.brand : (brand?.slug ?? brand?.name);
    if (slug) brands.set(slug, { slug, name: brand?.name ?? slug });
  }
  return {
    sizes,
    colors,
    features,
    brands: Array.from(brands.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
  };
}

const idOf = (p: Product) => (p as unknown as { _id: string })._id;

/** `query` is the API query string WITHOUT page and limit. */
export function useInfiniteProducts(query: string, startPage: number) {
  const [restored] = useState(() =>
    cameBack && cache?.key === query && Date.now() - cache.at < CACHE_MS
      ? cache
      : null,
  );
  const [state, setState] = useState<State>(
    () =>
      restored ?? {
        key: query,
        products: [],
        pages: 0,
        total: 0,
        hasNext: false,
        status: "loading",
        options: { sizes: [], colors: [], features: [], brands: [] },
      },
  );
  const [retry, setRetry] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const ctrlRef = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const firstSpan = useRef(
    Math.min(Math.max(startPage, 1), MAX_RESTORE_PAGES),
  );

  const initialQuery = useRef(query);

  const load = useCallback(async (key: string, append: boolean) => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    busy.current = true;

    const done = append ? stateRef.current.pages : 0;
    // ?page=N only applies to the filters the shopper arrived with
    const span = !append && key === initialQuery.current ? firstSpan.current : 1;
    setState((s) =>
      append
        ? { ...s, status: "more" }
        : {
            ...s,
            key,
            products: [],
            pages: 0,
            total: 0,
            hasNext: false,
            status: "loading",
          },
    );

    try {
      // A restore loads several pages in one request: page 1, bigger limit
      const page = append ? done + 1 : 1;
      const limit = PAGE_SIZE * span;
      const res = await fetch(
        `/api/product?${key}&page=${page}&limit=${limit}`,
        { signal: ctrl.signal },
      );
      const json = await res.json();
      if (!res.ok || !json.success || !Array.isArray(json.data))
        throw new Error(json.message);
      if (ctrl.signal.aborted) return;

      firstSpan.current = 1;
      setState((s) => {
        const seen = new Set(s.products.map(idOf));
        const fresh = (json.data as Product[]).filter((p) => !seen.has(idOf(p)));
        const total: number = json.pagination.total;
        return {
          key,
          products: [...s.products, ...fresh],
          pages: append
            ? done + 1
            : Math.max(1, Math.ceil(json.data.length / PAGE_SIZE)),
          total,
          hasNext: json.pagination.hasNextPage,
          status: "idle",
          options: addOptions(s.options, fresh),
        };
      });
    } catch {
      if (!ctrl.signal.aborted)
        setState((s) => ({ ...s, status: append ? "moreError" : "error" }));
    } finally {
      if (ctrlRef.current === ctrl) busy.current = false;
    }
  }, []);

  useEffect(() => {
    const s = stateRef.current;
    if (s.key === query && s.pages > 0 && s.status !== "loading") return;
    load(query, false);
    return () => ctrlRef.current?.abort();
  }, [query, retry, load]);

  useEffect(() => {
    if (state.status !== "idle") return;
    const scrollY = cache?.key === state.key ? cache.scrollY : 0;
    cache = { ...state, at: Date.now(), scrollY };
  }, [state]);

  const loadMore = useCallback(() => {
    const s = stateRef.current;
    if (busy.current || !s.hasNext || s.key !== query) return;
    load(query, true);
  }, [query, load]);

  const reload = useCallback(() => setRetry((n) => n + 1), []);

  return {
    ...state,
    // true on the very first render after a filter change, too
    loading: state.status === "loading" || state.key !== query,
    auto: state.status === "idle" && state.pages % AUTO_EVERY !== 0,
    restoreY: restored?.scrollY ?? null,
    loadMore,
    reload,
  };
}