// components/sections/trust-profile.tsx
"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Facebook,
  Instagram,
  MessageCircle,
  RefreshCcw,
  ShieldCheck,
  Star,
  Truck,
  Youtube,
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
    "Premium streetwear, made to fit.",
    "Ships across India in 3–5 days.",
    "Reviewed by top celebrities.",
  ],
  logo: "/logo.png", // falls back to initials if missing
  shopHref: "/products",
  stats: { orders: 12400, followers: 148200, rating: 4.9 },
};

// Your brand's social accounts — replace the links, remove any you don't use
const SOCIALS: { id: string; label: string; href: string; icon: ReactNode }[] = [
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

function Logo({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  if (BRAND.logo && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={BRAND.logo}
        alt={`${BRAND.name} logo`}
        draggable={false}
        onError={() => setFailed(true)}
        className={cn("rounded-2xl bg-white object-contain", className)}
      />
    );
  }
  return (
    <span
      aria-label={`${BRAND.name} logo`}
      className={cn(
        "flex items-center justify-center rounded-2xl bg-black font-extrabold tracking-tighter text-white",
        className,
      )}
    >
      {initials(BRAND.name)}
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
    <div className="flex flex-col">
      <span className="text-2xl font-extrabold leading-none tracking-tighter tabular-nums sm:text-4xl">
        {decimals ? v.toFixed(decimals) : compact.format(Math.round(v))}
      </span>
      <span className="mt-1 text-[11px] font-medium uppercase tracking-tight text-neutral-500 sm:text-xs">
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
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4 sm:gap-6">
              <Logo className="h-16 w-16 shrink-0 text-xl sm:h-28 sm:w-28 sm:text-4xl" />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-3xl font-extrabold uppercase leading-none tracking-tighter sm:text-5xl">
                  <span className="truncate">{BRAND.name}</span>
                  <BadgeCheck
                    size={24}
                    className="shrink-0 fill-black text-neutral-100"
                    aria-label="Verified"
                  />
                </p>
                <p className="mt-2 text-sm font-medium text-neutral-500">
                  @{BRAND.handle} · {BRAND.category}
                </p>
                <ul className="mt-3 space-y-0.5 text-sm leading-snug text-neutral-800">
                  {BRAND.bio.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex gap-8 sm:gap-12">
              <Stat label="Orders" value={BRAND.stats.orders} run={seen} />
              <Stat label="Followers" value={BRAND.stats.followers} run={seen} />
              <Stat
                label="Rating"
                value={BRAND.stats.rating}
                run={seen}
                decimals={1}
              />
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

        {/* ---------------- Trust boosters ---------------- */}
        <ul
          aria-label="Why shoppers trust us"
          className="mt-3 grid grid-cols-2 gap-3 sm:mt-5 sm:grid-cols-4 sm:gap-5"
        >
          {TRUST.map((t) => (
            <li
              key={t.id}
              className="flex flex-col gap-3 rounded-2xl bg-neutral-100 p-4 sm:p-5"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white">
                {t.icon}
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

        {/* ---------------- Customer reviews ---------------- */}
        <h3 className="mb-5 mt-8 text-2xl font-bold leading-none tracking-tighter text-black sm:mt-12 md:text-3xl">
          Customers say.
        </h3>
        <ul className="grid gap-3 sm:grid-cols-3 sm:gap-5">
          {customers.map((c) => (
            <li
              key={c.id}
              className="flex flex-col justify-between gap-6 rounded-2xl bg-neutral-100 p-5 sm:p-6"
            >
              <div>
                <Stars n={c.rating ?? 5} />
                <p className="mt-3 text-base font-semibold leading-snug tracking-tight text-black">
                  {c.quote}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-bold uppercase tracking-tight">
                  {c.name}
                  <span className="ml-2 font-medium normal-case text-neutral-500">
                    {c.city}
                  </span>
                </span>
                <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <BadgeCheck size={14} /> Verified
                </span>
              </div>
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