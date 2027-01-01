import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { reviewGuestbookEntry } from "../../../db/queries/update";
import { verifyReviewUrl } from "../../../helpers/reviewLink";

export const prerender = false;

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

const respond = (message: string, status = 200) =>
  new Response(message, { status, headers });

export const GET = (async ({ url }) => {
  const review = verifyReviewUrl(env.GUESTBOOK_REVIEW_SECRET, url);
  if (!review) return respond("This review link is invalid.", 403);

  const isSaved = await reviewGuestbookEntry(review.id, review.isSpam);
  if (!isSaved) return respond("This entry has already been reviewed.");
  if (review.isSpam) return respond("Entry marked as spam.");
  return new Response(null, {
    status: 303,
    headers: { ...headers, Location: "/guestbook" },
  });
}) satisfies APIRoute;

// Without this, Astro answers HEAD requests by running GET.
export const ALL = (() =>
  respond("Method not allowed", 405)) satisfies APIRoute;
