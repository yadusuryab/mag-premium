import Image from "next/image";
import Link from "next/link";
import { IconArrowUpRight, IconPencil } from "@tabler/icons-react";

// Server component, one <a> for the whole card (no nested links or buttons).
// Palette: light grey card, black type, a single orange accent.
export function ReviewsBento() {
  return (
    <Link
      href="/reviews"
      aria-label="Happy customers — read reviews or write a review"
      className="group relative isolate block w-full overflow-hidden rounded-[28px] bg-neutral-100 p-5 text-neutral-950 ring-1 ring-black/[0.04] transition-shadow duration-500 [contain:paint] hover:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 sm:p-6"
    >
      {/* Top row */}
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 rounded-full bg-white py-1.5 pl-3 pr-3.5 text-[13px] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-black/5">
          <span
            role="img"
            aria-label="5 out of 5 stars"
            className="text-[11px] leading-none tracking-[0.18em] text-[#fa5400]"
          >
            ★★★★★
          </span>
          5.0
        </span>
        <span className="grid size-10 place-items-center rounded-full bg-white text-neutral-950 shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-black/5 transition-colors duration-300 group-hover:bg-neutral-950 group-hover:text-white">
          <IconPencil className="size-[18px]" stroke={1.75} />
          <span className="sr-only">Write a review</span>
        </span>
      </div>

      {/* Screenshots: straight, side by side, full colour.
          Shorter ratio + width cap on larger screens so they don't get huge. */}
      <div className="mx-auto mt-5 grid max-w-[22rem] grid-cols-2 gap-3 sm:max-w-[26rem]">
        {[1, 2].map((n) => (
          <div
            key={n}
            className="relative aspect-[3/4] overflow-hidden rounded-xl bg-neutral-200 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.3)] ring-1 ring-black/[0.06] sm:aspect-[4/5]"
          >
            <Image
              src={`/reviews/${n}.avif`}
              alt="Customer review"
              fill
              sizes="(min-width: 640px) 200px, 45vw"
              quality={60}
              className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
          </div>
        ))}
      </div>

      {/* Copy */}
      <div className="mt-7">
        <h3 className="text-[2.5rem] font-black uppercase leading-[0.92] tracking-[-0.03em] sm:text-4xl">
          Happy
          <br />
          customers
        </h3>
        <p className="mt-3 text-sm text-neutral-500">
          Real reviews from real people.
        </p>
      </div>

      {/* CTA */}
      <span className="mt-6 flex h-14 items-center justify-between rounded-full bg-neutral-950 pl-7 pr-2 text-base font-semibold text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)] transition-transform duration-300 group-active:scale-[0.99]">
        Read reviews
        <span className="grid size-10 place-items-center rounded-full bg-[#fa5400] text-white transition-transform duration-300 group-hover:rotate-12">
          <IconArrowUpRight
            className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            stroke={2}
          />
        </span>
      </span>
    </Link>
  );
}