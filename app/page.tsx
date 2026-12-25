import Hero from "@/components/sections/hero";
import MarqueeStrip from "@/components/sections/marquee-strip";
import CategorySection from "@/components/sections/category";
import ProductsSection from "@/components/sections/products";
import PromoBanner from "@/components/sections/promo-banner";
import TrustBar from "@/components/sections/trust-bar";
import AboutTeaser from "@/components/sections/about-teaser";
import { getHomeProducts, getTrendingProducts } from "@/lib/queries/product";
import BrandsGrid from "@/components/sections/brand-grid";
import BrandsMarquee from "@/components/sections/brand-marquee";
import Link from "next/link";
import { Zap } from "lucide-react";
import OfferBanner from "@/components/cards/offer-banner";
import ReviewedBy from "@/components/sections/reviewed-by";
import ShopFor from "@/components/sections/shop-for";
import TrustProfile from "@/components/sections/trust-profile";
import CelebrityStories from "@/components/sections/celebrity-stories";
import { ReviewsBento } from "@/components/sections/review-bento";
import PickYourKick from "@/components/sections/pick";
export const revalidate = 60;
export default async function Home() {
  const [homeProducts, trendingProducts] = await Promise.all([
    getHomeProducts(),
    getTrendingProducts(),
  ]);

  return (
    <div className="flex flex-col">
      {/* 1 ── Hero carousel */}

      {/* <ReviewedBy /> */}
      <ShopFor />
      <CelebrityStories />
      <PickYourKick/>
      {/* 2 ── Scrolling promo ticker */}
      <ProductsSection
        products={homeProducts}
        title="New Arrivals"
        desc="Just landed"
        showViewAll={true}
        deskCols={4}
      />
      <div className="px-4 md:px-14 pb-4">
        <ReviewsBento />
      </div>
      {/* <BrandsMarquee /> */}
      {/* <MarqueeStrip /> */}

      {/* ── BOGO Offer Banner ── */}
      {/* <OfferBanner/> */}
      <BrandsGrid />
      {/* 3 ── Category grid */}
      <CategorySection />
      <TrustProfile />

      {/* 4 ── New arrivals product grid */}

      {/* 6 ── Trending products grid */}
      {/* <ProductsSection
        products={trendingProducts}
        title="Trending now"
        desc="most loved this week"
        showViewAll={true}
        deskCols={4}
      /> */}

      {/* 7 ── Trust badges */}
      {/* <TrustBar /> */}

      {/* 8 ── Brand story teaser */}
      <Hero />
    </div>
  );
}
