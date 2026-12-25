"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const LOGO = "/mag-logo2.png";
const KEY = "mag-intro-v2";
const REPLAY = false; // true = play on every refresh while testing

const DURATION = 2500; // ms
const LAYERS = 28; // 1px apart = thickness of the 3D logo

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const range = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const expoOut = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
const quartInOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2);

export default function SplashIntro() {
  const [phase, setPhase] = useState<"cover" | "play" | "done">("cover");
  const root = useRef<HTMLDivElement>(null);
  const bg = useRef<HTMLDivElement>(null);
  const skip = useRef<() => void>(() => {});

  useEffect(() => {
    if (phase === "done") return;
    let seen = false;
    try { seen = !REPLAY && !!sessionStorage.getItem(KEY); } catch {}
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("done");
      return;
    }
    if (phase === "cover") {
      setPhase("play");
      return;
    }

    const host = root.current!;
    const header = document.getElementById("header-logo") as HTMLImageElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (header) header.style.opacity = "0";

    let alive = true;
    let frame = 0;
    let stage: HTMLDivElement | undefined;

    const restore = () => {
      document.body.style.overflow = overflow;
      if (header) header.style.opacity = "";
    };
    const finish = () => {
      if (!alive) return;
      alive = false;
      cancelAnimationFrame(frame);
      restore();
      try { sessionStorage.setItem(KEY, "1"); } catch {}
      setPhase("done");
    };
    skip.current = finish;

    const start = async () => {
      const img = new Image();
      img.src = LOGO;
      await Promise.all([img.decode(), header?.decode()]);
      if (!alive) return;

      // Draw the logo, drop a solid background, and find the real artwork bounds
      const canvas = document.createElement("canvas");
      const fw = (canvas.width = 1024);
      const fh = (canvas.height = Math.round((fw * img.naturalHeight) / img.naturalWidth));
      const g = canvas.getContext("2d")!;
      g.drawImage(img, 0, 0, fw, fh);
      const data = g.getImageData(0, 0, fw, fh);
      const px = data.data;
      const [r, gr, b] = [px[0], px[1], px[2]];
      const opaque = px[3] > 250;
      let x0 = fw, y0 = fh, x1 = 0, y1 = 0;
      for (let i = 0; i < px.length; i += 4) {
        if (opaque && Math.abs(px[i] - r) + Math.abs(px[i + 1] - gr) + Math.abs(px[i + 2] - b) < 40) px[i + 3] = 0;
        if (px[i + 3] > 100) {
          const x = (i / 4) % fw;
          const y = Math.floor(i / 4 / fw);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x);
          y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      }
      g.putImageData(data, 0, 0);
      const face = canvas.toDataURL();
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#3a3a3a";
      g.fillRect(0, 0, fw, fh);
      const side = canvas.toDataURL();

      // Size and pivot are based on the artwork, not the empty space around it
      const W = host.clientWidth;
      const H = host.clientHeight;
      const cw = x1 - x0 + 1;
      const ch = y1 - y0 + 1;
      const artWidth = Math.min(W * 0.62, 440, (H * 0.35 * cw) / ch);
      const width = (artWidth * fw) / cw;
      const height = (width * fh) / fw;
      const ax = ((x0 + cw / 2) / fw) * width;
      const ay = ((y0 + ch / 2) / fh) * height;

      // Perspective and fade live on the stage, so the fade never flattens the 3D
      stage = document.createElement("div");
      stage.style.cssText = "position:absolute;inset:0;perspective:1200px;opacity:0";
      const mover = document.createElement("div");
      mover.style.cssText = `position:absolute;left:0;top:0;width:${width}px;height:${height}px;transform-origin:${ax}px ${ay}px;transform-style:preserve-3d`;

      const layer = (src: string, z: number) => {
        const el = document.createElement("img");
        el.src = src;
        el.style.cssText = `position:absolute;inset:0;width:100%;height:100%;max-width:none;transform:translateZ(${z}px)`;
        mover.appendChild(el);
        return el;
      };
      const sides: HTMLImageElement[] = [];
      for (let i = LAYERS; i > 0; i--) sides.push(layer(side, -i));
      layer(face, 0);

      // A single glint that crosses the face of the logo
      const glint = document.createElement("div");
      glint.style.cssText =
        `position:absolute;inset:0;transform:translateZ(.5px);` +
        `background:linear-gradient(105deg,transparent 42%,rgba(255,255,255,.75) 50%,transparent 58%) no-repeat;background-size:250% 100%;` +
        `-webkit-mask:url(${face}) center/100% 100% no-repeat;mask:url(${face}) center/100% 100% no-repeat`;
      mover.appendChild(glint);
      stage.appendChild(mover);
      host.appendChild(stage);

      let t0 = 0;
      const tick = (now: number) => {
        if (!alive) return;
        t0 ||= now;
        const t = now - t0;

        const enter = expoOut(range(t, 0, 1300));
        const fly = quartInOut(range(t, 1500, DURATION - 50));

        // Measured every frame so the landing stays exact if the layout shifts
        const to = header?.getBoundingClientRect();
        const view = host.getBoundingClientRect();
        const endScale = to ? to.width / width : 0.3;
        const endX = to ? to.left - view.left + ax * endScale : view.width / 2;
        const endY = to ? to.top - view.top + ay * endScale : view.height / 2;

        const x = lerp(view.width / 2, endX, fly);
        const y = lerp(view.height / 2, endY, fly);
        const scale = lerp(lerp(1.3, 1, enter), endScale, fly);
        const rotY = lerp(-65, 0, enter) + Math.sin(fly * Math.PI) * 22;
        const rotX = lerp(16, 0, enter);

        stage!.style.opacity = String(range(t, 0, 350));
        mover.style.transform =
          `translate3d(${x - ax}px,${y - ay}px,0) scale(${scale}) ` +
          `rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1,1,${Math.max(0.001, 1 - fly)})`;
        if (fly > 0.98) sides.forEach((el) => (el.style.visibility = "hidden"));
        glint.style.backgroundPosition = `${lerp(100, 0, range(t, 650, 1500))}% 0`;
        glint.style.opacity = t > 650 && t < 1500 ? "1" : "0";
        bg.current!.style.opacity = String(1 - range(t, 1750, DURATION - 50));

        if (t >= DURATION) return finish();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    start().catch(finish);

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      stage?.remove();
      restore();
    };
  }, [phase]);

  if (phase === "done") return null;
  if (phase === "cover") return <div className="fixed inset-0 z-[100] bg-white" />;

  return createPortal(
    <div
      ref={root}
      onClick={() => skip.current()}
      aria-hidden="true"
      className="fixed inset-0 z-[100] cursor-pointer overflow-hidden"
    >
      <div ref={bg} className="absolute inset-0 bg-white" />
    </div>,
    document.body
  );
}