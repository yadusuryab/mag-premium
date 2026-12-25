"use client";

import { Archivo } from "next/font/google";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ShoeStage from "./shoestage";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"] });

const API = "/api/product?featured=true&excludeSoldOut=true&limit=8";
// Change to your product page route
const productHref = (slug: string) => `/product/${slug}`;

type Product = {
  _id: string;
  name: string;
  slug: string;
  image: string | null;
  salesPrice: number;
  brand: { name: string } | null;
};

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const CSS = `
@keyframes kick-rise { from { transform: translateY(110%); } to { transform: translateY(0); } }
@keyframes kick-word { from { opacity: 0; transform: translateX(8%); } to { opacity: 1; transform: translateX(0); } }
.kick-rise { animation: kick-rise .7s cubic-bezier(.22,1,.36,1) both; }
.kick-word { animation: kick-word .9s cubic-bezier(.22,1,.36,1) both; }
@media (prefers-reduced-motion: reduce) {
  .kick-rise, .kick-word { animation: none; }
}
`;

const arrowClass =
  "grid size-12 shrink-0 place-items-center rounded-full bg-[#e5e5e5] text-[#111] transition duration-300 hover:bg-[#111] hover:text-white active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] sm:size-14";

const imageSrc = (p: Product) => `${p.image}?w=900&auto=format`;

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`size-6 ${flip ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M4 12h16M14 6l6 6-6 6" />
    </svg>
  );
}

export default function PickYourKick() {
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const [noWebGL, setNoWebGL] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(API, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Request failed");
        return res.json();
      })
      .then(({ data }: { data: Product[] }) => {
        setProducts(data.filter((p) => p.image));
        setStatus("ready");
      })
      .catch((err) => {
        if (err.name !== "AbortError") setStatus("error");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const count = products.length;
  const current = products[active];

  const move = (step: number) => {
    if (count) setActive((i) => (i + step + count) % count);
  };

  if (status === "ready" && !count) return null;

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-labelledby="pick-your-kick"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") move(-1);
        if (e.key === "ArrowRight") move(1);
      }}
      className={`${archivo.className} isolate overflow-hidden bg-[#f5f5f5] px-4 py-16 text-center text-[#111] sm:py-24`}
    >
      <style>{CSS}</style>

      <p className="text-base font-medium sm:text-lg">
        This week’s heat, on rotation.
      </p>
      <h2
        id="pick-your-kick"
        className="mx-auto mt-2 max-w-[9ch] overflow-hidden text-7xl font-black uppercase italic leading-[0.88] tracking-tight [font-stretch:62%] sm:max-w-none sm:text-9xl"
      >
        <span className={`block px-2 ${inView ? "kick-rise" : "invisible"}`}>
          Pick your kick.
        </span>
      </h2>

      {status === "error" ? (
        <p className="mt-12 text-neutral-600">
          Couldn’t load the sneakers. Refresh to try again.
        </p>
      ) : (
        <>
          {/* Stage: drag, swipe, or tap a side shoe */}
          <div
            tabIndex={0}
            aria-label="Sneakers. Use the left and right arrow keys to browse."
            className="relative -mx-4 mt-6 h-64 cursor-grab touch-pan-y select-none bg-[#f5f5f5] focus-visible:outline-2 focus-visible:outline-[#111] active:cursor-grabbing sm:h-80 lg:mx-auto lg:h-[26rem] lg:max-w-6xl"
            style={{ containerType: "inline-size" }}
          >
            {/* Giant brand name behind the shoe */}
            {current?.brand && (
              <div
                key={current._id}
                aria-hidden
                className="kick-word pointer-events-none absolute inset-0 flex items-center justify-center whitespace-nowrap text-[24cqw] font-black uppercase italic leading-none text-black/[0.06] [font-stretch:62%]"
              >
                {current.brand.name}
              </div>
            )}

            <div className="absolute left-1/2 top-[76%] h-8 w-2/5 max-w-md -translate-x-1/2 rounded-[50%] bg-black/20 blur-xl" />

            {status === "loading" && (
              <div className="absolute left-1/2 top-1/2 h-32 w-1/2 max-w-md -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-3xl bg-neutral-200" />
            )}

            {noWebGL && current ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageSrc(current)}
                alt={current.name}
                className="relative size-full object-contain mix-blend-multiply"
              />
            ) : (
              <ShoeStage
                images={products.map(imageSrc)}
                active={active}
                revealed={inView}
                onSelect={setActive}
                onFail={() => setNoWebGL(true)}
              />
            )}
          </div>

          <div aria-live="polite" className="min-h-32">
            {current && (
              <div key={current._id}>
                <p className="overflow-hidden text-sm font-semibold text-neutral-500">
                  <span className="kick-rise block">{current.brand?.name}</span>
                </p>
                <h3 className="mt-1 overflow-hidden text-3xl font-extrabold uppercase leading-tight [font-stretch:75%] sm:text-4xl">
                  <span className="kick-rise block [animation-delay:60ms]">
                    {current.name}
                  </span>
                </h3>
                <p className="mt-1 overflow-hidden text-lg font-medium">
                  <span className="kick-rise block [animation-delay:120ms]">
                    {inr.format(current.salesPrice)}
                  </span>
                </p>
              </div>
            )}
          </div>

          <div className="mx-auto mt-4 flex max-w-md items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous pair"
              className={arrowClass}
            >
              <Arrow flip />
            </button>
            {current && (
              <Link
                href={productHref(current._id)}
                className="group/cta flex h-14 flex-1 items-center justify-center gap-3 rounded-full bg-[#111] px-6 font-semibold text-white transition duration-300 hover:bg-neutral-700 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] sm:h-16 sm:text-lg"
              >
                View this pair
                <span className="transition-transform duration-300 group-hover/cta:translate-x-2">
                  <Arrow />
                </span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next pair"
              className={arrowClass}
            >
              <Arrow />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
