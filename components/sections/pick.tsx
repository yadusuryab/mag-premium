"use client";

import { Archivo } from "next/font/google";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"] });
const API = "/api/product?featured=true&excludeSoldOut=true&limit=8";

type Product = {
  _id: string;
  name: string;
  image: string | null;
  salesPrice: number;
  brand: { name: string } | null;
};

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

// Values taken from the reference, by distance from the front (0..3), at 360px width
const X = [0, 118.8, 189.2, 242];
const Y = [0, -11.7, -20.5, -24.9];
const S = [1, 0.6, 0.42, 0.3];
const O = [1, 0.92, 0.5, 0];

const at = (t: number[], d: number) => {
  const a = Math.min(Math.floor(d), 3);
  const b = Math.min(a + 1, 3);
  return t[a] + (t[b] - t[a]) * Math.min(d - a, 1);
};
const mod = (i: number, n: number) => ((i % n) + n) % n;

export default function PickYourKick() {
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(false);

  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const m = useRef({ pos: 0, v: 0, target: 0, raf: 0, t: 0 });
  const drag = useRef({ on: false, x: 0, start: 0, lastX: 0, lastT: 0, vel: 0, moved: false });
  const n = products.length;

  useEffect(() => {
    const c = new AbortController();
    fetch(API, { signal: c.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ data }: { data: Product[] }) => {
        setProducts(data.filter((p) => p.image));
        setStatus("ready");
      })
      .catch(() => !c.signal.aborted && setStatus("error"));
    return () => c.abort();
  }, []);

  useEffect(() => {
    if (!section.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown(true), { threshold: 0.2 });
    io.observe(section.current);
    return () => io.disconnect();
  }, []);

  // Writes straight to the DOM, so React never re-renders per frame
  const paint = useCallback(() => {
    if (!n || !stage.current) return;
    const k = Math.min(stage.current.clientWidth, 900) / 360;
    items.current.slice(0, n).forEach((el, i) => {
      if (!el) return;
      let d = mod(i - m.current.pos, n);
      if (d > n / 2) d -= n;
      const a = Math.abs(d);
      el.style.transform = `translate3d(calc(-50% + ${Math.sign(d) * at(X, a) * k}px), calc(-50% + ${at(Y, a) * k}px), 0) scale(${at(S, a)})`;
      el.style.opacity = String(at(O, a));
      el.style.zIndex = String(100 - Math.round(a * 20));
      el.style.pointerEvents = a > 2.5 ? "none" : "auto";
    });
  }, [n]);

  const run = useCallback(() => {
    const s = m.current;
    cancelAnimationFrame(s.raf);
    s.t = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - s.t) / 1000, 0.032);
      s.t = now;
      s.v += ((s.target - s.pos) * 120 - s.v * 21) * dt;
      s.pos += s.v * dt;
      const done = Math.abs(s.target - s.pos) < 0.001 && Math.abs(s.v) < 0.01;
      if (done) s.pos = s.target;
      paint();
      if (!done) s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  }, [paint]);

  const go = useCallback(
    (target: number) => {
      m.current.target = target;
      setActive(mod(target, n || 1));
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        m.current.pos = target;
        paint();
      } else run();
    },
    [n, paint, run]
  );

  useEffect(() => {
    paint();
    window.addEventListener("resize", paint);
    return () => {
      window.removeEventListener("resize", paint);
      cancelAnimationFrame(m.current.raf);
    };
  }, [paint]);

  const unit = () => (Math.min(stage.current!.clientWidth, 900) / 360) * X[1];

  const down = (e: React.PointerEvent) => {
    cancelAnimationFrame(m.current.raf);
    drag.current = { on: true, x: e.clientX, start: m.current.pos, lastX: e.clientX, lastT: e.timeStamp, vel: 0, moved: false };
  };
  const moveDrag = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g.on) return;
    const dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) < 6) return;
    if (!g.moved) e.currentTarget.setPointerCapture(e.pointerId);
    g.moved = true;
    g.vel = -(e.clientX - g.lastX) / unit() / Math.max((e.timeStamp - g.lastT) / 1000, 0.008);
    g.lastX = e.clientX;
    g.lastT = e.timeStamp;
    m.current.pos = g.start - dx / unit();
    paint();
  };
  const up = () => {
    const g = drag.current;
    if (!g.on) return;
    g.on = false;
    const flick = Math.max(-2, Math.min(2, g.vel * 0.18));
    m.current.v = g.moved ? g.vel : 0;
    go(Math.round(m.current.pos + (g.moved ? flick : 0)));
  };

  const step = (dir: number) => go(m.current.target + dir);
  const cur = products[active];
  const rise = `block transition duration-700 ease-[cubic-bezier(.22,1,.36,1)] ${shown ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"}`;
  const round = "grid size-14 shrink-0 place-items-center rounded-full border border-black/10 bg-white text-xl transition active:scale-90 hover:border-black";

  if (status === "ready" && !n) return null;

  return (
    <section ref={section} className={`${archivo.className} overflow-hidden bg-[#fbfaf8] py-16 text-center text-[#1a1a1a]`}>
      <style>{`@keyframes pyk-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}`}</style>
      <div className={rise}>This week’s heat, on rotation.</div>
      <h2 className={`${rise} mt-1 text-5xl font-extrabold tracking-tight delay-75 sm:text-7xl`}>Pick Your Kick.</h2>

      {status === "error" && <p className="mt-10">Couldn’t load the sneakers. Refresh to try again.</p>}

      <div
        ref={stage}
        tabIndex={0}
        aria-label="Sneaker carousel"
        onKeyDown={(e) => (e.key === "ArrowLeft" ? step(-1) : e.key === "ArrowRight" && step(1))}
        onPointerDown={down}
        onPointerMove={moveDrag}
        onPointerUp={up}
        onPointerCancel={up}
        className={`relative mx-auto h-[82vw] max-h-[30rem] max-w-5xl touch-pan-y select-none transition duration-1000 ${shown ? "scale-100 opacity-100" : "scale-90 opacity-0"}`}
      >
        {products.map((p, i) => (
          <Link
            key={p._id}
            ref={(el) => {
              items.current[i] = el;
            }}
            href={`/product/${p._id}`}
            draggable={false}
            onClick={(e) => {
              if (drag.current.moved) return e.preventDefault();
              if (i !== active) {
                e.preventDefault();
                let d = mod(i - active, n);
                if (d > n / 2) d -= n;
                go(m.current.target + d);
              }
            }}
            className="absolute left-1/2 top-1/2 w-[82%] max-w-[34rem] opacity-0 will-change-transform"
          >
            <span className="absolute inset-x-[8%] -bottom-6 h-12 bg-[radial-gradient(closest-side,rgba(0,0,0,.16),transparent)]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${p.image}?w=1100&auto=format`} alt={p.name} draggable={false} decoding="async" className="relative w-full" />
          </Link>
        ))}
      </div>

      {cur && (
        <div className="px-4">
          <div key={cur._id} aria-live="polite" className="min-h-28 animate-[pyk-in_.5s_cubic-bezier(.22,1,.36,1)_both]">
            <span className="font-mono text-xs text-neutral-500">{cur.brand?.name}</span>
            <b className="mt-1 block text-2xl font-bold tracking-tight sm:text-4xl">{cur.name}</b>
            <i className="mt-1 block text-lg not-italic">{inr.format(cur.salesPrice)}</i>
          </div>
          <div className="mx-auto mt-4 flex max-w-md items-center gap-3">
            <button onClick={() => step(-1)} aria-label="Previous" className={round}>←</button>
            <Link href={`/product/${cur._id}`} className="flex h-14 flex-1 items-center justify-center rounded-full bg-[#1a1a1a] font-semibold text-white transition active:scale-[0.97]">
              View this pair
            </Link>
            <button onClick={() => step(1)} aria-label="Next" className={round}>→</button>
          </div>
        </div>
      )}
    </section>
  );
}