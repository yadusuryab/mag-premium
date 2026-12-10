import { client } from "@/sanity/lib/client";

export async function getReviewImages(): Promise<string[]> {
  const query = `*[_type == "review" && isApproved == true && count(reviewImages) > 0].reviewImages[].asset->url`;
  return client.fetch(query);
}