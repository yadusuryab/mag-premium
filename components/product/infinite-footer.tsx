"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { focusRing } from "@/components/product/filters";

const pill = cn(
  "inline-flex h-12 min-w-[220px] items-center justify-center rounded-full px-8 text-sm font-semibold transition-colors",
  focusRing,
);

export function InfiniteFooter({
  shown,
  total,
  hasNext,
  auto,
  loading,
  failed,
  onMore,
}: {
  shown: number;
  total: number;
  hasNext: boolean;
  auto: boolean;
  loading: boolean;
  failed: boolean;
  onMore: () => void;
}) {
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !auto || !hasNext) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && onMore(),
      { rootMargin: "0px 0px 800px 0px" }, // fetch before the shopper gets there
    );
    io.observe(el);
    return () => io.disconnect();
  }, [auto, hasNext, shown, onMore]);

  if (shown === 0) return null;

  return (
    <div className="flex flex-col items-center pt-2 text-center">
      <div ref={sentinel} aria-hidden="true" className="h-px w-full" />

      {loading && (
        <div
          aria-hidden="true"
          className="grid w-full grid-cols-2 gap-4 pb-8 md:grid-cols-3"
        >
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="animate-pulse motion-reduce:animate-none">
              <div className="aspect-[3/4] rounded-2xl bg-neutral-100" />
              <div className="mt-3 h-4 w-3/4 rounded bg-neutral-100" />
              <div className="mt-2 h-4 w-1/3 rounded bg-neutral-100" />
            </div>
          ))}
        </div>
      )}

      <p role="status" className="text-sm font-medium text-neutral-500">
        {loading
          ? "Loading more products…"
          : `You’ve viewed ${shown} of ${total} products`}
      </p>
      <div
        aria-hidden="true"
        className="mt-3 h-1 w-48 overflow-hidden rounded-full bg-neutral-200"
      >
        <div
          className="h-full bg-black transition-[width] duration-500"
          style={{ width: `${Math.min(100, (shown / total) * 100)}%` }}
        />
      </div>

      {failed && (
        <p role="alert" className="mt-4 text-sm font-medium">
          More products didn’t load. Check your connection.
        </p>
      )}
      {hasNext && !loading && (failed || !auto) && (
        <button
          type="button"
          onClick={onMore}
          className={cn(pill, "mt-5 bg-black text-white hover:bg-neutral-700")}
        >
          {failed ? "Try again" : "Load more"}
        </button>
      )}
    </div>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 2);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!show) return null;

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
        })
      }
      className={cn(
        "fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-black text-white shadow-lg",
        focusRing,
      )}
    >
      <ArrowUp className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}