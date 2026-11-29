// components/sections/shop-for.tsx
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

type Item = { label: string; image: string; href: string }

const ITEMS: Item[] = [
  { label: 'Men', image: '/men.jpeg', href: '/products?category=men' },
  { label: 'Women', image: '/women.webp', href: '/products?category=ladies' },
]

export default function ShopFor({ items = ITEMS }: { items?: Item[] }) {
  return (
    <section className="w-full py-6 sm:py-10" aria-label="Shop for">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <h2 className="mb-5 text-2xl font-bold leading-none tracking-tighter text-black md:text-3xl">
          Shop for.
        </h2>

        <ul className="grid grid-cols-2 gap-3 sm:gap-5">
          {items.map((item, i) => (
            <li key={item.label}>
              <Link
                href={item.href}
                aria-label={`Shop ${item.label}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black sm:aspect-[5/4] md:aspect-[16/10]"
              >
                <Image
                  src={item.image}
                  alt=""
                  fill
                  priority={i === 0}
                  sizes="(min-width: 1440px) 680px, 50vw"
                  className="object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 sm:p-6">
                  <span className="text-3xl font-extrabold uppercase leading-none tracking-tighter text-white sm:text-5xl">
                    {item.label}
                  </span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition-transform duration-300 group-hover:rotate-45 sm:h-12 sm:w-12">
                    <ArrowUpRight size={20} />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}