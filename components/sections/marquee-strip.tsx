"use client";

const ITEMS = [
  "Free shipping on orders paid online",
  "Handpicked fashion, curated just for you",
  "Secure checkout, 100% safe payments",
];

const Group = ({ hidden }: { hidden?: boolean }) => (
  <ul aria-hidden={hidden} className="flex shrink-0 items-center">
    {[...ITEMS, ...ITEMS].map((text, i) => (
      <li key={i} className="flex items-center whitespace-nowrap text-md font-bold tracking-tight">
        {text}
        <span aria-hidden="true" className="mx-6 h-1 w-1 rounded-full bg-white/40" />
      </li>
    ))}
  </ul>
);

export default function MarqueeStrip() {
  return (
    <>
      <style>{`
        @keyframes marquee { to { transform: translateX(-50%); } }
        .marquee-track { animation: marquee 40s linear infinite; }
        .marquee-track:hover { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .marquee-track { animation: none; } }
      `}</style>

      {/* Outer wrapper clips overflow from the tilt; py gives the rotated band room */}
      <div className="w-full overflow-hidden py-3">
        <section
          aria-label="Store highlights"
          className="-ml-[5%] w-[110%] -rotate-[1.5deg] select-none overflow-hidden bg-black py-3 text-white"
        >
          <div className="marquee-track flex w-max will-change-transform">
            <Group />
            <Group hidden />
          </div>
        </section>
      </div>
    </>
  );
}