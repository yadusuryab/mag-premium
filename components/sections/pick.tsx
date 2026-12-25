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

const ORBIT_MS = 2400; // one full loop; rests for the remainder of the 3s

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

// Turntable size at 360px stage width
const RADIUS = 122;
const LIFT = 34; // how much higher the rear shoes sit
const smooth = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * c * (c * (c * 6 - 15) + 10); // zero speed and acceleration at both ends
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
      const angle = Math.min(a, 2) * 0.42 * Math.PI;
      const depth = (Math.cos(angle) + 1) / 2; // 1 = front, 0 = back
      const x = Math.sign(d) * Math.sin(angle) * RADIUS * k;
      const y = -(1 - depth) * LIFT * k;
      // Front and both sides are solid; a 4th shoe shows only while turning
      const edge = n >= 3 ? Math.min(1, (n / 2 - a) * 2) : 1;
      const opacity = (1 - smooth((a - 1) / 0.8)) * edge;
      el.style.transform = `translate3d(calc(-50% + ${x}px), calc(-50% + ${y}px), 0) scale(${0.3 + 0.7 * depth * depth})`;
      el.style.opacity = String(opacity);
      el.style.zIndex = String(Math.round(depth * 100));
      el.style.pointerEvents = opacity < 0.5 ? "none" : "auto";
    });
  }, [n]);

  const run = useCallback(() => {
    const s = m.current;
    cancelAnimationFrame(s.raf);
    s.t = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - s.t) / 1000, 0.032);
      s.t = now;
      s.v += ((s.target - s.pos) * 200 - s.v * 26) * dt;
      s.pos += s.v * dt;
      const done = Math.abs(s.target - s.pos) < 0.001 && Math.abs(s.v) < 0.01;
      if (done) s.pos = s.target;
      paint();
      if (!done) s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  }, [paint]);

  // Autoplay: one full loop, ending on the shoe it started from
  const orbit = useCallback(() => {
    const s = m.current;
    cancelAnimationFrame(s.raf);
    const from = s.pos;
    const to = s.target + n;
    const start = performance.now();
    s.target = to;
    s.v = 0;
    const tick = (now: number) => {
      const p = Math.min(Math.max((now - start) / ORBIT_MS, 0), 1);
      s.pos = from + (to - from) * smooth(p); // slow start, fast middle, soft stop
      paint();
      if (p < 1) s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  }, [n, paint]);

  const go = useCallback(
    (target: number) => {
      m.current.target = target;
      // Take the short way round, even if a loop was interrupted
      if (n) m.current.pos += Math.round((target - m.current.pos) / n) * n;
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

  // Every 3s, go one full orbit and come back to the current shoe
  useEffect(() => {
    if (!shown || n < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      const hovering = matchMedia("(hover: hover)").matches && section.current?.matches(":hover");
      if (document.hidden || drag.current.on || hovering) return;
      orbit();
    }, 3000);
    return () => clearInterval(id);
  }, [shown, n, active, orbit]);

  const unit = () => (Math.min(stage.current!.clientWidth, 900) / 360) * RADIUS;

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
    <section ref={section} className={`${archivo.className} overflow-hidden bg-[linear-gradient(#f1eeea,#fbfaf8_70%)] py-16 text-center text-[#1a1a1a]`}>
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
        className={`relative mx-auto h-[76vw] max-h-[30rem] max-w-5xl touch-pan-y select-none transition duration-1000 ${shown ? "scale-100 opacity-100" : "scale-90 opacity-0"}`}
      >
        {/* Showroom: spotlight, floor and display podium */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_70%_at_50%_25%,#fff,transparent)]" />
          <div className="absolute inset-x-0 bottom-0 h-[38%] bg-[radial-gradient(ellipse_60%_100%_at_50%_40%,rgba(0,0,0,.07),transparent_75%)]" />
        </div>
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
            className="absolute left-1/2 top-[46%] w-[58%] max-w-[26rem] opacity-0 will-change-[transform,opacity]"
          >
            {/* Display stand: it moves, scales and fades with its shoe */}
            <span aria-hidden className="absolute inset-x-[6%] -bottom-9 h-14">
              <span className="absolute inset-x-0 bottom-0 h-3/4 rounded-[50%] bg-[#d8d2c9] shadow-[0_14px_24px_rgba(0,0,0,.18)]" />
              <span className="absolute inset-x-0 bottom-1/4 h-1/4 bg-[linear-gradient(90deg,#d8d2c9,#f4f1ec,#d8d2c9)]" />
              <span className="absolute inset-x-0 top-0 h-3/4 rounded-[50%] bg-[radial-gradient(closest-side,#fff,#eeeae4)]" />
              <span className="absolute inset-x-[14%] top-[14%] h-1/2 bg-[radial-gradient(closest-side,rgba(0,0,0,.3),transparent)]" />
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${p.image}?w=1100&auto=format`} alt={p.name} draggable={false} decoding="async" className="relative w-full" />
          </Link>
        ))}
      </div>

      {cur && (
        <div className="px-4">
          <p className="mb-3 font-mono text-xs tabular-nums text-neutral-500">
            {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")} · Drag to spin · Tap a stand
          </p>
          <div key={cur._id} className="min-h-28 animate-[pyk-in_.5s_cubic-bezier(.22,1,.36,1)_both]">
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