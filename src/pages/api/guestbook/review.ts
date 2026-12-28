import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { reviewGuestbookEntry } from "../../../db/queries/update";
import { verifyReviewUrl } from "../../../helpers/reviewLink";

export const prerender = false;

const respond = (message: string, status = 200) =>
  new Response(message, {
    status,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });

export const GET = (async ({ url }) => {
  const review = await verifyReviewUrl(env.GUESTBOOK_REVIEW_SECRET, url);
  if (!review) return respond("This review link is invalid.", 403);

  const isSpam = review.action === "spam";
  if (!(await reviewGuestbookEntry(review.id, isSpam))) {
    return respond("This entry has already been reviewed.");
  }
  return respond(isSpam ? "Entry marked as spam." : "Entry approved.");
}) satisfies APIRoute;

// Without this, Astro answers HEAD requests by running GET.
export const ALL = (() =>
  respond("Method not allowed", 405)) satisfies APIRoute;
