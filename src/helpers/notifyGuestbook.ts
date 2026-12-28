import { env } from "cloudflare:workers";
import { getPendingEntries } from "../db/queries/select";
import { getReviewUrl } from "./reviewLink";

// Quoted so that visitor text can't pass for the review links.
const quote = (text: string) =>
  text.replace(/\r\n?/g, "\n").replace(/^/gm, "> ");

export async function notifyPendingEntries(origin: string) {
  const secret = env.GUESTBOOK_REVIEW_SECRET;
  const entries = await getPendingEntries();
  if (entries.length === 0) return;

  const sections = entries.map(
    ({ id, author, url, content }) => `${quote(
      `From: ${author}${url ? ` (${url})` : ""}\n\n${content}`,
    )}

Approve: ${getReviewUrl(secret, origin, id, "approve")}
Mark as spam: ${getReviewUrl(secret, origin, id, "spam")}`,
  );

  await env.EMAIL.send({
    from: { name: "ky.fyi guestbook", email: "guestbook@ky.fyi" },
    to: env.GUESTBOOK_NOTIFY_TO,
    subject: "Guestbook entries to review",
    text: sections.join("\n\n---\n\n"),
  });
}
