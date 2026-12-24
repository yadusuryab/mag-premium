// lib/product-description.ts
// Fallback descriptions, used only when the backend has none.
// Deterministic: the same product always gets the same text (no hydration mismatch).

type Input = {
  _id: string;
  name: string;
  sizes?: string[] | null;
  colors?: string[] | null;
  features?: string[] | null;
};

// First match wins, so specific words come before general ones ("t-shirt" before "shirt").
const CATEGORIES: [RegExp, string][] = [
  [/\b(t-?shirts?|tees?)\b/i, "Easy to pair with jeans, joggers or shorts for a relaxed everyday look."],
  [/\b(shirts?)\b/i, "Wear it tucked in for work or open over a tee on the weekend."],
  [/\b(jeans|trousers?|pants?|chinos?|joggers?|shorts)\b/i, "Style it with a simple tee or a crisp shirt, depending on the plan."],
  [/\b(hoodies?|sweatshirts?|jackets?|sweaters?)\b/i, "A handy layer for cool evenings, travel and casual outings."],
  [/\b(dress(es)?|kurtas?|kurtis?|sarees?|tops?)\b/i, "Dress it up with accessories or keep it simple for daytime."],
  [/\b(shoes?|sneakers?|sandals?|slippers?|boots?)\b/i, "An easy match for your daily outfits, from errands to outings."],
  [/\b(watch(es)?)\b/i, "A neat finishing touch for both office wear and casual looks."],
  [/\b(bags?|backpacks?|wallets?|purses?)\b/i, "A practical companion for keeping your essentials together."],
];

const OPENERS = [
  (n: string) => `Meet the ${n}, a simple way to refresh your collection.`,
  (n: string) => `The ${n} is made for those who like to keep things stylish and easy.`,
  (n: string) => `Add the ${n} to your everyday line-up.`,
  (n: string) => `Looking for something new? Take a closer look at the ${n}.`,
  (n: string) => `The ${n} brings a fresh choice to your daily routine.`,
  (n: string) => `Say hello to the ${n}, picked for everyday use.`,
];

const GENERIC = [
  "A versatile pick that fits easily into daily life.",
  "Great for yourself, and a thoughtful option for gifting.",
  "Simple to choose and easy to enjoy day after day.",
  "A useful addition whether you are at home or on the go.",
];

const CLOSERS = [
  "Choose your favourite and add it to your cart today.",
  "Make it yours in just a few taps.",
  "Order now and give your collection an update.",
  "Add it to your cart while you are here.",
];

// Small string hash (FNV-1a) so each product picks a stable variation.
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

const pick = <T,>(list: T[], seed: string): T => list[hash(seed) % list.length];

const joinList = (items: string[]) =>
  items.length < 2
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

export function generateDescription(p: Input): string {
  const name = p.name.trim();
  const colors = p.colors ?? [];
  const sizes = p.sizes ?? [];
  const features = p.features ?? [];

  const category = CATEGORIES.find(([pattern]) => pattern.test(name));
  const intro = `${pick(OPENERS, p._id + "o")(name)} ${
    category ? category[1] : pick(GENERIC, p._id + "g")
  }`;

  const facts: string[] = [];
  if (colors.length === 1) facts.push(`Comes in ${colors[0].toLowerCase()}.`);
  if (colors.length > 1)
    facts.push(`Available in ${joinList(colors.map((c) => c.toLowerCase()))}.`);
  if (sizes.length === 1) facts.push(`Size: ${sizes[0]}.`);
  if (sizes.length > 1) facts.push(`Choose from sizes ${joinList(sizes)}.`);
  if (features.length)
    facts.push(`Highlights: ${features.slice(0, 3).join("; ")}.`);

  return [intro, facts.join(" "), pick(CLOSERS, p._id + "c")]
    .filter(Boolean)
    .join("\n\n");
}