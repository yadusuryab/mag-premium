// components/sections/reviewed-by.tsx
"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as RPointerEvent,
} from "react";
import {
  ArrowLeft,
  BadgeCheck,
  ChevronRight,
  Star,
  Undo2,
  Verified,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Review = {
  id: string;
  name: string;
  role: string;
  quote: string;
  image?: string;
  avatar?: string;
  rating?: number;
};

const REVIEWS: Review[] = [
  {
    id: "1",
    name: "Hashiree",
    role: "Actor",
    quote: "Clean, fast and the fits are unreal. Checkout took seconds.",
    image: "/reviews/one.jpeg",
    avatar: "/reviews/one.jpeg",
    rating: 5,
  },
  {
    id: "2",
    name: "Shazzamm",
    role: "Athlete",
    quote: "Finally a store that feels premium and ships on time.",
    image: "/reviews/two.jpg",
    avatar: "/reviews/two.jpg",
    rating: 5,
  },
  {
    id: "3",
    name: "Mammotty",
    role: "Actor",
    quote: "Clean, fast and the fits are unreal. Checkout took seconds.",
    image: "/reviews/three.jpeg",
    avatar: "/reviews/three.jpeg",
    rating: 5,
  },
];

const THRESHOLD = 110; // px drag to commit
const VELOCITY = 0.5; // px/ms flick to commit
const FLY_MS = 300;
const VISIBLE = 3;
const TILTS = [0, -6, 5, -4, 6, -5]; // fixed → no hydration mismatch
const EASE_OUT = "cubic-bezier(0.22,1,0.36,1)";

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const Avatar = memo(function Avatar({
  r,
  className,
  style,
}: {
  r: Review;
  className?: string;
  style?: CSSProperties;
}) {
  const src = r.avatar || r.image;
  return src ? (
    <img
      src={src}
      alt=""
      width={48}
      height={48}
      loading="lazy"
      decoding="async"
      draggable={false}
      style={style}
      className={cn("rounded-full object-cover", className)}
    />
  ) : (
    <span
      style={style}
      className={cn(
        "flex items-center justify-center rounded-full bg-black text-sm font-extrabold text-white",
        className,
      )}
    >
      {initials(r.name)}
    </span>
  );
});

// Every card is driven by --dx / --p so promotion between depths is continuous
// (no jump when the stack advances).
const cardTransform = (depth: number, tilt: number) => {
  if (depth === 0) {
    return "translate3d(calc(var(--dx,0) * 1px), calc(var(--dx,0) * 0.04px), 0) rotate(calc(var(--dx,0) * 0.0555deg))";
  }
  const e = `(${depth} - var(--p,0))`;
  const k = depth === 1 ? "(1 - var(--p,0))" : "1";
  return `translate3d(calc(${tilt * 2}px * ${k}), calc(${e} * 14px), 0) rotate(calc(${tilt}deg * ${k})) scale(calc(1 - ${e} * 0.05))`;
};

const raf2 = (fn: () => void) =>
  requestAnimationFrame(() => requestAnimationFrame(fn));

export default function ReviewedBy({
  reviews = REVIEWS,
}: {
  reviews?: Review[];
}) {
  const n = reviews.length;
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [top, setTop] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [hinted, setHinted] = useState(false);

  const deckRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const mountedRef = useRef(false);
  const wasOpen = useRef(false);

  const dxRef = useRef(0);
  const startX = useRef(0);
  const lastX = useRef(0);
  const lastT = useRef(0);
  const velRef = useRef(0);
  const dragging = useRef(false);
  const lock = useRef(false); // blocks input during animations (ref → no stale closures)
  const lastDir = useRef<1 | -1>(1);
  const raf = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /* ---------- CSS-var driver (zero React renders while dragging) ---------- */
  const apply = useCallback((dx: number) => {
    const el = deckRef.current;
    if (!el) return;
    el.style.setProperty("--dx", String(dx));
    el.style.setProperty("--p", String(Math.min(Math.abs(dx) / THRESHOLD, 1)));
  }, []);

  // immediate write, cancels any pending drag frame
  const setVars = useCallback(
    (dx: number) => {
      dxRef.current = dx;
      if (raf.current) {
        cancelAnimationFrame(raf.current);
        raf.current = 0;
      }
      apply(dx);
    },
    [apply],
  );

  // rAF-throttled write for pointermove
  const queueVars = useCallback(
    (dx: number) => {
      dxRef.current = dx;
      if (raf.current) return;
      raf.current = requestAnimationFrame(() => {
        raf.current = 0;
        apply(dxRef.current);
      });
    },
    [apply],
  );

  // disable transitions for the next two frames
  const snapOnce = useCallback(() => {
    const el = deckRef.current;
    if (!el) return;
    el.dataset.snap = "1";
    raf2(() => delete el.dataset.snap);
  }, []);

  // place top card off-screen instantly, then glide it home
  const flyIn = useCallback(
    (from: number) => {
      const el = deckRef.current;
      if (!el) return;
      el.dataset.snap = "1";
      setVars(from);
      raf2(() => {
        delete el.dataset.snap;
        setVars(0);
      });
    },
    [setVars],
  );

  /* ---------- open / close ---------- */
  const close = useCallback(() => setOpen(false), []);

  const openDeck = useCallback(() => {
    clearTimeout(timer.current);
    lock.current = false;
    dragging.current = false;
    setTop(0);
    setLeaving(false);
    setVars(0);
    if (mountedRef.current) {
      setOpen(true);
    } else {
      // first open before idle-mount: mount hidden, then open so the fade runs
      mountedRef.current = true;
      setMounted(true);
      raf2(() => setOpen(true));
    }
  }, [setVars]);

  /* ---------- actions ---------- */
  const fling = useCallback(
    (dir: 1 | -1) => {
      if (lock.current || n < 2) return;
      lock.current = true;
      lastDir.current = dir;
      setHinted(true);
      setLeaving(true);
      setVars(dir * Math.max(window.innerWidth, 500));
      timer.current = setTimeout(() => {
        snapOnce();
        setVars(0);
        setTop((t) => (t + 1) % n);
        setLeaving(false);
        lock.current = false;
      }, FLY_MS);
    },
    [n, setVars, snapOnce],
  );

  const undo = useCallback(() => {
    if (lock.current || n < 2) return;
    lock.current = true;
    setHinted(true);
    setTop((t) => (t - 1 + n) % n);
    flyIn(lastDir.current * Math.max(window.innerWidth, 500));
    timer.current = setTimeout(() => {
      lock.current = false;
    }, FLY_MS);
  }, [n, flyIn]);

  /* ---------- effects ---------- */
  // Idle-mount overlay + preload photos so the first open is instant
  useEffect(() => {
    const t = setTimeout(() => {
      mountedRef.current = true;
      setMounted(true);
      reviews.forEach((r) => {
        [r.image, r.avatar].forEach((src) => {
          if (!src) return;
          const i = new Image();
          i.decoding = "async";
          i.src = src;
        });
      });
    }, 600);
    return () => clearTimeout(t);
  }, [reviews]);

  // Scroll lock (no layout shift) + keyboard — depends ONLY on `open`
  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPad = body.style.paddingRight;
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (sbw > 0) body.style.paddingRight = `${sbw}px`;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") fling(1);
      else if (e.key === "ArrowLeft") undo();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPad;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, fling, undo]);

  // Focus management
  useEffect(() => {
    if (open) {
      closeRef.current?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      triggerRef.current?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      cancelAnimationFrame(raf.current);
    },
    [],
  );

  /* ---------- pointer handling ---------- */
  const onDown = (e: RPointerEvent) => {
    if (lock.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startX.current = lastX.current = e.clientX;
    lastT.current = e.timeStamp;
    velRef.current = 0;
    dragging.current = true;
    if (deckRef.current) deckRef.current.dataset.drag = "1";
  };

  const onMove = (e: RPointerEvent) => {
    if (!dragging.current) return;
    const dt = e.timeStamp - lastT.current;
    if (dt > 0) {
      const v = (e.clientX - lastX.current) / dt;
      velRef.current = velRef.current * 0.6 + v * 0.4; // smoothed
    }
    lastX.current = e.clientX;
    lastT.current = e.timeStamp;
    queueVars(e.clientX - startX.current);
  };

  const onUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (deckRef.current) delete deckRef.current.dataset.drag;
    const dx = dxRef.current;
    const v = velRef.current;
    const far = Math.abs(dx) > THRESHOLD;
    const flick = Math.abs(v) > VELOCITY && Math.abs(dx) > 24;
    if (far || flick) fling(dx > 0 ? 1 : -1);
    else setVars(0);
  };

  if (!n) return null;

  const visible = Array.from({ length: Math.min(VISIBLE, n) }, (_, d) => ({
    depth: d,
    idx: (top + d) % n,
  })).sort((a, b) => a.idx - b.idx); // stable DOM order → no node moves, no flicker

  return (
    <>
      <style>{`
        .rb-deck[data-drag] .rb-card,
        .rb-deck[data-snap] .rb-card { transition: none !important; }
        @keyframes rb-nudge {
          0%, 82%, 100% { transform: translateX(0); }
          88% { transform: translateX(-8px); }
          94% { transform: translateX(0); }
          97% { transform: translateX(-4px); }
        }
        @keyframes rb-swipe {
          0%, 100% { transform: translateX(0); opacity: .6; }
          50% { transform: translateX(6px); opacity: 1; }
        }
        .rb-nudge { animation: rb-nudge 6s ease-in-out 2s infinite; }
        .rb-nudge:hover { animation: none; }
        .rb-swipe { animation: rb-swipe 1.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .rb-nudge, .rb-swipe { animation: none; }
          .rb-card { transition-duration: 1ms !important; }
        }
      `}</style>

      {/* Trigger tab */}
      <button
        ref={triggerRef}
        onClick={openDeck}
        aria-label="Our website reviewed by celebrities"
        aria-haspopup="dialog"
        tabIndex={open ? -1 : 0}
        className={cn(
          "fixed right-0 top-1/2 z-40 -translate-y-1/2 transition-opacity duration-300",
          open && "pointer-events-none opacity-0",
        )}
      >
        <span className="rb-nudge block">
          <span className="flex flex-col items-center gap-3 rounded-l-2xl bg-black/80 px-2.5 pb-3 pt-3.5 text-white ring-1 ring-white/10 backdrop-blur-xl transition-transform duration-200 hover:-translate-x-1">
            <span className="flex flex-col items-center -space-y-3">
              {reviews.slice(0, 3).map((r, i) => (
                <Avatar
                  key={r.id}
                  r={r}
                  style={{ zIndex: 3 - i }}
                  className="h-9 w-9 ring-2 ring-black"
                />
              ))}
              {n > 3 && (
                <span className="relative z-0 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[11px] font-extrabold text-black ring-2 ring-black">
                  +{n - 3}
                </span>
              )}
            </span>
            <span className="rotate-180 text-base font-semibold tracking-tighter [writing-mode:vertical-rl]">
              Our Website <br /> Reviewed by
            </span>
            <ArrowLeft size={16} />
          </span>
        </span>
      </button>

      {mounted && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reviewed by"
          aria-hidden={!open}
          className={cn(
            "fixed inset-0 z-50 flex flex-col items-center justify-center overscroll-contain bg-black/60 px-4 transition-[opacity,visibility] duration-300 sm:bg-black/30 sm:backdrop-blur-md",
            open ? "visible opacity-100" : "invisible opacity-0",
          )}
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <button
            ref={closeRef}
            onClick={close}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-black shadow-lg transition-transform hover:scale-105 active:scale-95 sm:right-8 sm:top-8"
          >
            <X size={18} />
          </button>

          <div
            className={cn(
              "mb-5 text-center text-white transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
              open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
            )}
          >
            <p className="flex items-center justify-center gap-1.5 text-base font-bold tracking-tight text-white/70">
              Verified reviews <Verified size={18} />
            </p>
            <h2 className="mt-1 text-3xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-5xl">
              Reviewed by the best
            </h2>
          </div>

          {/* Card stack */}
          <div
            ref={deckRef}
            className={cn(
              "rb-deck relative h-[min(64svh,580px)] w-[min(88vw,400px)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
              open
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-10 scale-95 opacity-0",
            )}
          >
            {visible.map(({ depth, idx }) => {
              const r = reviews[idx];
              const isTop = depth === 0;
              const tilt = TILTS[idx % TILTS.length];
              const rating = Math.max(0, Math.min(5, r.rating ?? 5));

              return (
                <article
                  key={r.id}
                  aria-hidden={!isTop}
                  onPointerDown={isTop ? onDown : undefined}
                  onPointerMove={isTop ? onMove : undefined}
                  onPointerUp={isTop ? onUp : undefined}
                  onPointerCancel={isTop ? onUp : undefined}
                  style={{
                    transform: cardTransform(depth, tilt),
                    opacity: leaving && isTop ? 0 : 1,
                    zIndex: VISIBLE - depth,
                    transition: `transform ${FLY_MS}ms ${EASE_OUT}, opacity ${FLY_MS}ms ease`,
                    willChange: "transform",
                    touchAction: isTop ? "pan-y" : undefined,
                    pointerEvents: isTop ? "auto" : "none",
                  }}
                  className={cn(
                    "rb-card absolute inset-0 flex select-none flex-col overflow-hidden rounded-[28px] bg-white p-2.5 text-black shadow-[0_18px_40px_rgba(0,0,0,0.3)] [backface-visibility:hidden]",
                    isTop && "cursor-grab active:cursor-grabbing",
                  )}
                >
                  <div className="relative min-h-0 flex-1 overflow-hidden rounded-[20px] bg-neutral-100">
                    {r.image ? (
                      <img
                        src={r.image}
                        alt={r.name}
                        draggable={false}
                        decoding="async"
                        loading="eager"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-7xl font-extrabold text-black/10">
                        {initials(r.name)}
                      </div>
                    )}
                  </div>

                  <div className="relative px-3 pb-3 pt-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        r={r}
                        className="h-12 w-12 shrink-0 ring-2 ring-black/10"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="flex items-center gap-1.5 text-lg font-extrabold uppercase leading-none tracking-tight">
                          <span className="truncate">{r.name}</span>
                          <BadgeCheck
                            size={16}
                            className="shrink-0 fill-black text-white"
                          />
                        </h3>
                        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.2em] text-black/50">
                          {r.role}
                        </p>
                      </div>
                      <div
                        className="flex shrink-0 gap-0.5"
                        aria-label={`${rating} out of 5 stars`}
                      >
                        {Array.from({ length: rating }).map((_, i) => (
                          <Star
                            key={i}
                            size={13}
                            className="fill-orange-500 text-orange-500"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-3 text-[15px] font-medium leading-snug text-black/80">
                      “{r.quote}”
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Controls */}
          <div
            className={cn(
              "mt-7 flex flex-col items-center gap-4 transition-[transform,opacity] delay-100 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
              open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
            )}
          >
            {!hinted && n > 1 && (
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-white/80">
                Swipe
                <ChevronRight size={14} className="rb-swipe" />
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={undo}
                aria-label="Previous review"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30 active:scale-95"
              >
                <Undo2 size={18} />
              </button>

              <div className="flex w-24 gap-1" aria-hidden>
                {reviews.map((r, i) => (
                  <span
                    key={r.id}
                    className={cn(
                      "h-[3px] flex-1 rounded-full transition-colors duration-300",
                      i === top ? "bg-white" : "bg-white/35",
                    )}
                  />
                ))}
              </div>

              <button
                onClick={() => fling(1)}
                aria-label="Next review"
                className="flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold tracking-tight text-black shadow-lg transition hover:bg-neutral-200 active:scale-95"
              >
                Next <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}