// components/sections/trust-profile.tsx
"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Instagram,
  MessageCircle,
  RefreshCcw,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  EDIT THIS BLOCK — only show numbers and reviews that are real      */
/* ------------------------------------------------------------------ */

type Customer = {
  id: string;
  name: string;
  city: string;
  quote: string;
  rating?: number;
};

const BRAND = {
  handle: "mag.shoppy",
  name: "Mag Shoppy",
  category: "Sneaker (Brand)",
  bio: [
    "EST. 2021",
    "Premium streetwear, made to fit.",
    "Ships across India in 3–5 days.",
    "Reviewed by top celebrities.",
  ],
  logo: "/logo.png", // falls back to initials if missing
  shopHref: "/products",
  stats: { orders: 12400, followers: 165400, rating: 4.9 },
};

// Your brand's social accounts — replace the links, remove any you don't use
const SOCIALS: { id: string; label: string; href: string; icon: ReactNode }[] =
  [
    {
      id: "ig",
      label: "Instagram",
      href: "https://instagram.com/mag.shoppy",
      icon: <Instagram size={16} />,
    },
    {
      id: "wa",
      label: "WhatsApp",
      href: "https://wa.me/910000000000",
      icon: <MessageCircle size={16} />,
    },
  ];

const CUSTOMERS: Customer[] = [
  {
    id: "c1",
    name: "Arjun",
    city: "Kozhikode",
    quote: "Got my order in 3 days. Fabric quality is better than the photos.",
    rating: 5,
  },
  {
    id: "c2",
    name: "Nihala",
    city: "Kochi",
    quote: "Size guide was accurate. Exchange was painless.",
    rating: 5,
  },
  {
    id: "c3",
    name: "Sanjay",
    city: "Bengaluru",
    quote: "Third order now. Packaging alone feels premium.",
    rating: 5,
  },
];

// Keep only promises you actually honour
const TRUST: { id: string; title: string; sub: string; icon: ReactNode }[] = [
  {
    id: "t1",
    title: "Verified buyers",
    sub: "Every review is a real order",
    icon: <BadgeCheck size={20} />,
  },
  {
    id: "t2",
    title: "Secure payments",
    sub: "UPI, cards & Cash on Delivery",
    icon: <ShieldCheck size={20} />,
  },
  {
    id: "t3",
    title: "Fast shipping",
    sub: "Delivered in 3–5 days",
    icon: <Truck size={20} />,
  },
  {
    id: "t4",
    title: "Easy exchange",
    sub: "Size issue? We swap it",
    icon: <RefreshCcw size={20} />,
  },
];

/* ------------------------------------------------------------------ */

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const IG_RING =
  "bg-[conic-gradient(from_200deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5,#feda75)]";

function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen] as const;
}

function useCountUp(target: number, run: boolean, ms = 1200) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - t0) / ms, 1);
      setV(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, ms]);
  return v;
}

/** Logo inside an Instagram story ring */
function Logo({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={cn("inline-flex rounded-full p-[3px]", IG_RING, className)}
    >
      <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-neutral-100 p-[3px]">
        {BRAND.logo && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={BRAND.logo}
            alt={`${BRAND.name} logo`}
            draggable={false}
            onError={() => setFailed(true)}
            className="h-full w-full rounded-full bg-white object-contain"
          />
        ) : (
          <span
            aria-label={`${BRAND.name} logo`}
            className="flex h-full w-full items-center justify-center rounded-full bg-black text-xl font-extrabold tracking-tighter text-white sm:text-4xl"
          >
            {initials(BRAND.name)}
          </span>
        )}
      </span>
    </span>
  );
}

function Stars({ n, size = 14 }: { n: number; size?: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: n }).map((_, i) => (
        <Star key={i} size={size} className="fill-black text-black" />
      ))}
    </span>
  );
}

/** Instagram-style stat: bold number, light label, inline */
function Stat({
  label,
  value,
  run,
  decimals = 0,
}: {
  label: string;
  value: number;
  run: boolean;
  decimals?: number;
}) {
  const v = useCountUp(value, run);
  return (
    <div className="flex flex-col items-center sm:flex-row sm:items-baseline sm:gap-1.5">
      <span className="text-lg font-extrabold leading-none tracking-tighter tabular-nums sm:text-xl">
        {decimals ? v.toFixed(decimals) : compact.format(Math.round(v))}
      </span>
      <span className="mt-1 text-[13px] text-neutral-500 sm:mt-0 sm:text-base sm:text-neutral-800">
        {label}
      </span>
    </div>
  );
}

export default function TrustProfile({
  customers = CUSTOMERS,
}: {
  customers?: Customer[];
}) {
  const [rootRef, seen] = useInView<HTMLDivElement>();
  const [following, setFollowing] = useState(false);

  return (
    <section
      className="w-full py-6 text-neutral-900 sm:py-10"
      aria-label={`About ${BRAND.name}`}
    >
      <div ref={rootRef} className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <h2 className="mb-5 text-2xl font-bold leading-none tracking-tighter text-black md:text-3xl">
          Why {BRAND.name}.
        </h2>

        {/* ---------------- Brand card ---------------- */}
        <div className="rounded-2xl bg-neutral-100 p-4 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:gap-10">
            {/* Logo + (mobile) stats */}
            <div className="flex items-center gap-5 sm:block">
              <Logo className="h-[88px] w-[88px] shrink-0 sm:h-36 sm:w-36" />
              <div className="flex flex-1 justify-around sm:hidden">
                <Stat label="orders" value={BRAND.stats.orders} run={seen} />
                <Stat
                  label="followers"
                  value={BRAND.stats.followers}
                  run={seen}
                />
                <Stat
                  label="rating"
                  value={BRAND.stats.rating}
                  run={seen}
                  decimals={1}
                />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              {/* Handle + follow */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <p className="flex items-center gap-1.5 text-2xl font-extrabold uppercase leading-none tracking-tighter sm:text-4xl">
                  <span className="truncate">{BRAND.name}</span>
                  <BadgeCheck
                    size={24}
                    className="shrink-0 fill-sky-500 text-neutral-100"
                    aria-label="Verified"
                  />
                </p>
                <button
                  type="button"
                  onClick={() => setFollowing((f) => !f)}
                  aria-pressed={following}
                  className={cn(
                    "h-8 rounded-full px-5 text-sm font-semibold transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black",
                    following
                      ? "bg-neutral-200 text-black hover:bg-neutral-300"
                      : "bg-black text-white hover:bg-neutral-800",
                  )}
                >
                  {following ? "Following" : "Follow"}
                </button>
              </div>

              <p className="mt-2 text-sm font-medium text-neutral-500">
                @{BRAND.handle} · {BRAND.category}
              </p>

              {/* Desktop stats */}
              <div className="mt-4 hidden gap-8 sm:flex">
                <Stat label="orders" value={BRAND.stats.orders} run={seen} />
                <Stat
                  label="followers"
                  value={BRAND.stats.followers}
                  run={seen}
                />
                <Stat
                  label="rating"
                  value={BRAND.stats.rating}
                  run={seen}
                  decimals={1}
                />
              </div>

              <ul className="mt-3 space-y-0.5 text-sm leading-snug text-neutral-800">
                {BRAND.bio.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Social accounts */}
          <ul
            aria-label="Social accounts"
            className="mt-6 flex flex-wrap gap-2 border-t border-neutral-200 pt-5"
          >
            {SOCIALS.map((so) => (
              <li key={so.id}>
                <a
                  href={so.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${BRAND.name} on ${so.label}`}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-black px-5 text-sm font-semibold text-white transition hover:bg-neutral-800 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  {so.icon}
                  {so.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* ---------------- Trust boosters (story-ring icons) ---------------- */}
        <ul
          aria-label="Why shoppers trust us"
          className="mt-3 grid grid-cols-2 gap-3 sm:mt-5 sm:grid-cols-4 sm:gap-5"
        >
          {TRUST.map((t) => (
            <li
              key={t.id}
              className="flex flex-col gap-3 rounded-2xl bg-neutral-100 p-4 sm:p-5"
            >
              <span
                className={cn(
                  "inline-flex h-12 w-12 rounded-full p-[2px]",
                  IG_RING,
                )}
              >
                <span className="flex h-full w-full items-center justify-center rounded-full bg-black text-white ring-2 ring-neutral-100">
                  {t.icon}
                </span>
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-bold tracking-tight sm:text-base">
                  {t.title}
                </span>
                <span className="mt-1 block text-xs text-neutral-600 sm:text-sm">
                  {t.sub}
                </span>
              </span>
            </li>
          ))}
        </ul>

        {/* ---------------- Customer reviews (comment-style) ---------------- */}
        <h3 className="mb-5 mt-8 text-2xl font-bold leading-none tracking-tighter text-black sm:mt-12 md:text-3xl">
          Customers say.
        </h3>
        <ul className="grid gap-3 sm:grid-cols-3 sm:gap-5">
          {customers.map((c) => (
            <li
              key={c.id}
              className="flex flex-col justify-between gap-6 rounded-2xl bg-neutral-100 p-5 sm:p-6"
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "inline-flex h-10 w-10 shrink-0 rounded-full p-[2px]",
                    IG_RING,
                  )}
                >
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-white text-xs font-bold text-black ring-2 ring-neutral-100">
                    {initials(c.name)}
                  </span>
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="flex items-center gap-1 text-sm font-bold tracking-tight">
                    {c.name.toLowerCase()}
                    <BadgeCheck
                      size={14}
                      className="fill-sky-500 text-neutral-100"
                    />
                  </span>
                  <span className="block truncate text-xs text-neutral-500">
                    {c.city}
                  </span>
                </span>
                <span className="ml-auto">
                  <Stars n={c.rating ?? 5} size={12} />
                </span>
              </div>
              <p className="text-base font-semibold leading-snug tracking-tight text-black">
                {c.quote}
              </p>
            </li>
          ))}
        </ul>

        {/* ---------------- Closing CTA ---------------- */}
        <Link
          href={BRAND.shopHref}
          className="group mt-3 flex items-center justify-between gap-3 rounded-2xl bg-black p-4 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black sm:mt-5 sm:p-6"
        >
          <span className="text-xl font-extrabold uppercase leading-none tracking-tighter sm:text-3xl">
            Join {compact.format(BRAND.stats.orders)}+ happy customers
          </span>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition-transform duration-300 group-hover:rotate-45 sm:h-12 sm:w-12">
            <ArrowUpRight size={20} />
          </span>
        </Link>
      </div>
    </section>
  );
}
