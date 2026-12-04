// components/sections/celebrity-stories.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  EDIT THIS BLOCK — only use real, approved celebrity reviews        */
/* ------------------------------------------------------------------ */

type Celebrity = {
  id: string;
  name: string;
  handle?: string;
  role: string;
  quote: string;
  image: string; // circle avatar + first slide
  slides?: string[]; // optional extra story images (first = image)
  rating?: number;
};

const SHOP_HREF = "/products";
const STORY_MS = 5000;

const CELEBRITIES: Celebrity[] = [
  {
    id: "1",
    name: "Hashiree",
    handle: "hashiree",
    role: "Actor",
    quote: "Clean, fast and the fits are unreal. Checkout took seconds.",
    image: "/reviews/one.jpeg",
    rating: 5,
  },
  {
    id: "2",
    name: "Shazzamm",
    handle: "shazzamm",
    role: "Athlete",
    quote: "Finally a store that feels premium and ships on time.",
    image: "/reviews/two.jpg",
    rating: 5,
  },
  {
    id: "3",
    name: "Mammotty",
    handle: "mammotty",
    role: "Actor",
    quote: "Clean, fast and the fits are unreal. Checkout took seconds.",
    image: "/reviews/three.jpeg",
    rating: 5,
  },
];

/* ------------------------------------------------------------------ */

type View = { c: number; s: number };

export default function CelebrityStories({
  celebrities = CELEBRITIES,
}: {
  celebrities?: Celebrity[];
}) {
  const [view, setView] = useState<View | null>(null);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [watched, setWatched] = useState<Record<string, boolean>>({});

  const elapsed = useRef(0);
  const downAt = useRef(0);
  const returnFocus = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const n = celebrities.length;
  const slidesOf = (i: number) => {
    const c = celebrities[i];
    return c.slides?.length ? c.slides : [c.image];
  };

  const open = (c: number) => {
    returnFocus.current = document.activeElement as HTMLElement;
    setView({ c, s: 0 });
  };
  const close = useCallback(() => {
    setView(null);
    setPaused(false);
    returnFocus.current?.focus({ preventScroll: true });
  }, []);

  const next = useCallback(() => {
    if (!view) return;
    if (view.s < slidesOf(view.c).length - 1)
      setView({ c: view.c, s: view.s + 1 });
    else if (view.c < n - 1) setView({ c: view.c + 1, s: 0 });
    else close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, n, close, celebrities]);

  const prev = useCallback(() => {
    if (!view) return;
    if (view.s > 0) setView({ c: view.c, s: view.s - 1 });
    else if (view.c > 0) setView({ c: view.c - 1, s: 0 });
    else {
      elapsed.current = 0;
      setProgress(0);
    }
  }, [view]);

  const jump = useCallback(
    (d: 1 | -1) =>
      setView((v) => {
        if (!v) return v;
        const c = v.c + d;
        return c < 0 || c >= n ? v : { c, s: 0 };
      }),
    [n],
  );

  // reset timer + mark watched whenever the slide changes
  const key = view ? `${view.c}-${view.s}` : "";
  useEffect(() => {
    elapsed.current = 0;
    setProgress(0);
    if (view) {
      const id = celebrities[view.c].id;
      setWatched((w) => (w[id] ? w : { ...w, [id]: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // auto-advance
  useEffect(() => {
    if (!view || paused) return;
    let raf = 0;
    const t0 = performance.now() - elapsed.current;
    const tick = (t: number) => {
      const e = t - t0;
      elapsed.current = e;
      const p = Math.min(e / STORY_MS, 1);
      setProgress(p);
      if (p >= 1) {
        next();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [view, paused, next]);

  // scroll lock + keyboard
  const isOpen = view !== null;
  useEffect(() => {
    if (!isOpen) return;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPad = body.style.paddingRight;
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (sbw > 0) body.style.paddingRight = `${sbw}px`;
    closeRef.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPad;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close, next, prev]);

  const cur = view ? celebrities[view.c] : null;
  const slides = view ? slidesOf(view.c) : [];

  return (
    <section className="w-full py-6 sm:py-10" aria-label="Celebrity reviews">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <h2 className="text-2xl font-bold leading-none tracking-tighter text-black md:text-3xl">
          Reviewed by top celebrities.
        </h2>
        <p className="mt-2 text-sm text-neutral-500">Tap a story to watch.</p>

        {/* Story circles */}
        <ul
          className="mt-5 flex gap-5 overflow-x-auto pb-2 sm:gap-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Celebrity stories"
        >
          {celebrities.map((c, i) => (
            <li key={c.id} className="shrink-0">
              <button
                onClick={() => open(i)}
                aria-label={`Watch ${c.name}'s review`}
                className="group flex w-20 flex-col items-center gap-2 focus-visible:outline-none sm:w-28"
              >
                <span
                  className={cn(
                    "rounded-full p-[3px] transition-transform duration-300 group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-black group-focus-visible:ring-offset-2 sm:p-1",
                    watched[c.id]
                      ? "bg-neutral-300"
                      : "bg-[linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)]",
                  )}
                >
                  <span className="block rounded-full bg-white p-[3px] sm:p-1">
                    <span className="relative block h-[68px] w-[68px] overflow-hidden rounded-full bg-neutral-100 sm:h-[104px] sm:w-[104px]">
                      <Image
                        src={c.image}
                        alt=""
                        fill
                        sizes="104px"
                        className="object-cover object-top"
                      />
                    </span>
                  </span>
                </span>
                <span className="flex max-w-full items-center gap-1 text-xs font-semibold sm:text-sm">
                  <span className="truncate">{c.name}</span>
                  <BadgeCheck
                    size={13}
                    className="shrink-0 fill-sky-500 text-white"
                  />
                </span>
                <span className="-mt-1.5 text-[11px] text-neutral-500 sm:text-xs">
                  {c.role}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Story viewer */}
      {view && cur && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${cur.name}'s review story`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black sm:bg-black/90"
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          {/* desktop: jump between celebrities */}
          {view.c > 0 && (
            <button
              onClick={() => jump(-1)}
              aria-label="Previous celebrity"
              className="absolute left-6 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black sm:flex"
            >
              <ChevronLeft size={20} />
            </button>
          )}
          {view.c < n - 1 && (
            <button
              onClick={() => jump(1)}
              aria-label="Next celebrity"
              className="absolute right-6 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black sm:flex"
            >
              <ChevronRight size={20} />
            </button>
          )}

          <button
            ref={closeRef}
            onClick={close}
            aria-label="Close"
            className="absolute right-4 top-4 z-30 hidden h-10 w-10 items-center justify-center rounded-full bg-white text-black sm:flex"
          >
            <X size={20} />
          </button>

          <div className="relative h-full w-full overflow-hidden bg-neutral-900 sm:h-[min(92svh,820px)] sm:w-auto sm:aspect-[9/16] sm:rounded-2xl">
            <Image
              key={key}
              src={slides[view.s]}
              alt={`${cur.name} review`}
              fill
              priority
              sizes="(min-width: 640px) 462px, 100vw"
              className="object-cover object-top"
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/60 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

            {/* tap layer: hold = pause, left third = back, rest = next */}
            <div
              className="absolute inset-0 z-10 touch-none select-none"
              onPointerDown={() => {
                downAt.current = Date.now();
                setPaused(true);
              }}
              onPointerUp={(e) => {
                setPaused(false);
                if (Date.now() - downAt.current < 250) {
                  const r = e.currentTarget.getBoundingClientRect();
                  if (e.clientX - r.left < r.width / 3) prev();
                  else next();
                }
              }}
              onPointerLeave={() => setPaused(false)}
              onPointerCancel={() => setPaused(false)}
            />

            {/* progress bars + header */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3">
              <div className="flex gap-1" aria-hidden>
                {slides.map((_, i) => (
                  <span
                    key={i}
                    className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35"
                  >
                    <span
                      className="block h-full bg-white"
                      style={{
                        width:
                          i < view.s
                            ? "100%"
                            : i === view.s
                              ? `${progress * 100}%`
                              : "0%",
                      }}
                    />
                  </span>
                ))}
              </div>

              <div className="mt-3 flex items-center gap-2.5 text-white">
                <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/60">
                  <Image
                    src={cur.image}
                    alt=""
                    fill
                    sizes="36px"
                    className="object-cover object-top"
                  />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="flex items-center gap-1 text-sm font-semibold">
                    <span className="truncate">
                      {cur.handle ?? cur.name.toLowerCase()}
                    </span>
                    <BadgeCheck
                      size={14}
                      className="shrink-0 fill-sky-500 text-white"
                    />
                  </p>
                  <p className="text-xs text-white/70">{cur.role}</p>
                </div>
                <button
                  onClick={close}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label="Close"
                  className="pointer-events-auto ml-auto flex h-9 w-9 items-center justify-center rounded-full sm:hidden"
                >
                  <X size={22} />
                </button>
              </div>
            </div>

            {/* caption */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-5 pb-8 text-white sm:p-6">
              <span className="mb-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase leading-none tracking-tight text-black">
                <BadgeCheck size={13} className="fill-sky-500 text-white" />
                Celebrity review
              </span>
              <p className="text-2xl font-extrabold uppercase leading-none tracking-tighter">
                {cur.name}
              </p>
              <span
                className="mt-2 flex gap-0.5"
                aria-label={`${cur.rating ?? 5} out of 5 stars`}
              >
                {Array.from({
                  length: Math.max(0, Math.min(5, cur.rating ?? 5)),
                }).map((_, i) => (
                  <Star key={i} size={14} className="fill-white text-white" />
                ))}
              </span>
              <p className="mt-3 text-lg font-semibold leading-snug tracking-tight">
                “{cur.quote}”
              </p>
              <Link
                href={SHOP_HREF}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                className="pointer-events-auto mt-5 inline-flex h-11 w-full items-center justify-center rounded-full bg-white text-sm font-semibold text-black transition active:scale-95"
              >
                Shop now
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
