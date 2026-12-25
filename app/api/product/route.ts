import { sanityClient } from "@/lib/sanity";
import { NextRequest, NextResponse } from "next/server";

const SORT: Record<string, string> = {
  newest: "_createdAt desc",
  price_asc: "salesPrice asc",
  "price-asc": "salesPrice asc",
  price_desc: "salesPrice desc",
  "price-desc": "salesPrice desc",
  rating: "coalesce(rating, 0) desc",
};

const PINNED = 15; // featured products shown first

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const num = (k: string, d: number) => {
    const n = parseFloat(sp.get(k) ?? "");
    return Number.isFinite(n) ? n : d;
  };
  const list = (k: string) => sp.get(k)?.split(",").filter(Boolean) ?? [];
  const flag = (k: string) => sp.get(k) === "true";

  const page = Math.max(1, Math.floor(num("page", 1)));
  const limit = Math.min(96, Math.max(1, Math.floor(num("limit", 12))));
  const start = (page - 1) * limit;
  const home = flag("home");

  // Every user value goes in as a GROQ $parameter, never into the query text
  const params: Record<string, string | number | string[]> = {
    minPrice: num("minPrice", 0),
    maxPrice: num("maxPrice", 999999),
  };
  const where = [
    '_type == "product"',
    "salesPrice >= $minPrice",
    "salesPrice <= $maxPrice",
  ];
  const add = (
    condition: string,
    name: string,
    value: string | number | string[],
  ) => {
    where.push(condition);
    params[name] = value;
  };

  const q = sp.get("q")?.trim();
  if (q)
    add(
      "(name match $q || description match $q || pt::text(description) match $q)",
      "q",
      `*${q}*`,
    );
  const category = sp.get("category");
  if (category)
    add("category->slug.current == $category", "category", category);
  const brands = list("brands");
  if (brands.length) add("brand->slug.current in $brands", "brands", brands);
  for (const field of ["sizes", "colors", "features"]) {
    const values = list(field);
    if (values.length)
      add(`count((${field}[])[@ in $${field}]) > 0`, field, values);
  }
  const minRating = num("minRating", 0);
  if (minRating > 0) add("rating >= $minRating", "minRating", minRating);
  if (flag("featured") || home) where.push("featured == true");
  if (flag("onSale")) where.push("salesPrice < price");
  if (flag("buyOneGetOne")) where.push("buyOneGetOne == true");
  if (flag("excludeSoldOut")) where.push("soldOut != true");
  if (flag("unisex")) where.push("unisex == true");

  const filter = where.join(" && ");
  const sort = sp.get("sort") ?? "newest";
  // _id breaks ties, so products can't repeat or go missing between pages
  const order = `| order(${SORT[sort] ?? SORT.newest}, _id asc)`;
  // A price or rating sort, or a search, keeps its own order
  const pinFeatured = !home && !q && sort === "newest";

  const shared = `
    _id, name, "slug": slug.current, "image": images[0].asset->url,
    price, salesPrice, rating, featured, soldOut, quantity, buyOneGetOne,
    "unisex": coalesce(unisex, false),
    "category": category->title,
    "categorySlug": category->slug.current,
    "brand": brand->{ _id, name, "slug": slug.current, "logo": logo.asset->url }
  `;
  const full = `
    ${shared}, sizes, colors, features, description,
    "images": images[]{
      _type == "image" => { "_type": "image", "url": asset->url, "alt": alt },
      _type == "video" => {
        "_type": "video", "videoUrl": videoFile.asset->url,
        "externalUrl": videoUrl, "poster": poster.asset->url,
        "title": title, "alt": alt
      }
    }
  `;

  try {
    if (home) {
      const data = await sanityClient.fetch(
        `*[${filter}] ${order} [0...4] { ${shared} }`,
        params,
      );
      return NextResponse.json({
        success: true,
        data,
        pagination: {
          page: 1,
          limit: 4,
          total: data.length,
          hasNextPage: false,
        },
      });
    }

    let listOrder = order;
    let listParams: typeof params = params;
    if (pinFeatured) {
      // Top featured: best rated first, then newest. Sold-out ones aren't pinned
      const pinned: string[] = await sanityClient.fetch(
        `*[${filter} && featured == true && soldOut != true]
          | order(coalesce(rating, 0) desc, _createdAt desc, _id asc)
          [0...${PINNED}]._id`,
        params,
      );
      // Pinned products sort by rating; all others share -1 and follow by newest
      listOrder = `| order(select(_id in $pinned => coalesce(rating, 0), -1) desc, _createdAt desc, _id asc)`;
      listParams = { ...params, pinned };
    }

    const [data, total] = await Promise.all([
      sanityClient.fetch(
        `*[${filter}] ${listOrder} [${start}...${start + limit}] { ${full} }`,
        listParams,
      ),
      sanityClient.fetch(`count(*[${filter}])`, params),
    ]);

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        hasNextPage: start + limit < total,
      },
    });
  } catch (error) {
    console.error("[/api/product] Error:", error);
    return NextResponse.json(
      { success: false, message: "Fetch failed" },
      { status: 500 },
    );
  }
}