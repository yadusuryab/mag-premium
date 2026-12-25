"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  images: string[];
  active: number;
  revealed: boolean;
  onSelect: (i: number) => void;
  onFail: () => void;
};

const cache = new Map<string, string>();

// Removes only the white connected to the edges, so cream soles stay intact
function cutout(img: HTMLImageElement) {
  const c = document.createElement("canvas");
  const w = (c.width = img.naturalWidth);
  const h = (c.height = img.naturalHeight);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h);
  const d = data.data;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (p: number) => {
    if (seen[p]) return;
    seen[p] = 1;
    const i = p * 4;
    if (d[i + 3] < 20 || Math.min(d[i], d[i + 1], d[i + 2]) > 248) {
      d[i + 3] = 0;
      stack.push(p);
    }
  };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < w * (h - 1)) push(p + w);
  }
  ctx.putImageData(data, 0, 0);
  return c.toDataURL("image/png");
}

function Shoe({ src }: { src: string }) {
  const [url, setUrl] = useState(cache.get(src));

  useEffect(() => {
    if (cache.has(src)) return setUrl(cache.get(src));
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      let out = src;
      try { out = cutout(img); } catch {}
      cache.set(src, out);
      setUrl(out);
    };
    img.onerror = () => setUrl(src);
    img.src = src;
  }, [src]);

  if (!url) return null;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" draggable={false} className="size-full object-contain object-bottom drop-shadow-[0_14px_12px_rgba(0,0,0,0.18)]" />
      {/* floor reflection */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" draggable={false} className="absolute left-0 top-full size-full -scale-y-100 object-contain object-bottom opacity-15 [mask-image:linear-gradient(to_top,black,transparent_45%)]" />
    </>
  );
}

export default function ShoeStage({ images, active, revealed, onSelect }: Props) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const start = useRef<number | null>(null);
  const n = images.length;

  return (
    <div
      className="absolute inset-0 overflow-hidden [perspective:1100px]"
      onPointerDown={(e) => (start.current = e.clientX)}
      onPointerUp={(e) => {
        const dx = start.current === null ? 0 : e.clientX - start.current;
        start.current = null;
        if (n && Math.abs(dx) > 40) onSelect((active + (dx < 0 ? 1 : -1) + n) % n);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
    >
      {/* ceiling light */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-[76%] w-3/4 -translate-x-1/2 bg-gradient-to-b from-white to-white/0 [clip-path:polygon(38%_0,62%_0,100%_100%,0_100%)]" />
      {/* plinth */}
      <div className="pointer-events-none absolute left-1/2 top-[72%] h-[12%] w-3/5 max-w-xl -translate-x-1/2 rounded-[50%] bg-neutral-300" />
      <div className="pointer-events-none absolute left-1/2 top-[70%] h-[12%] w-3/5 max-w-xl -translate-x-1/2 rounded-[50%] border border-white bg-gradient-to-b from-neutral-100 to-white shadow-lg" />

      {images.map((src, i) => {
        let o = (i - active + n) % n;
        if (o > n / 2) o -= n;
        const main = o === 0;
        const near = Math.abs(o) <= 1;
        return (
          <div
            key={src}
            onClick={() => near && !main && onSelect(i)}
            className="absolute left-1/2 top-[14%] h-[62%] w-[64%] max-w-lg transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
            style={{
              transform: `translateX(calc(-50% + ${o * 82}%)) translateY(${revealed ? 0 : -30}px) scale(${main ? 1 : 0.5}) rotateY(${main ? tilt.x * 24 : o * -25}deg) rotateX(${main ? tilt.y * -10 : 0}deg)`,
              opacity: revealed && near ? (main ? 1 : 0.4) : 0,
              filter: main ? "none" : "blur(2px)",
              zIndex: main ? 2 : 1,
              pointerEvents: near ? "auto" : "none",
            }}
          >
            <Shoe src={src} />
          </div>
        );
      })}
    </div>
  );
}