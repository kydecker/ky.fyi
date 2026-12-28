import { env } from "cloudflare:workers";
import { getPendingEntries } from "../db/queries/select";
import { getReviewUrl } from "./reviewLink";

const singleLine = (text: string) => text.replace(/\s+/g, " ");

// Quoted so that visitor text can't pass for the review links.
const quote = (text: string) => text.replace(/^/gm, "> ");

export async function notifyPendingEntries(origin: string) {
  const secret = env.GUESTBOOK_REVIEW_SECRET;
  const entries = await getPendingEntries();
  if (entries.length === 0) return;

  const sections = await Promise.all(
    entries.map(async ({ id, author, url, content }) =>
      [
        quote(`From: ${singleLine(author)}`),
        ...(url ? [quote(`URL: ${singleLine(url)}`)] : []),
        ">",
        quote(content.replace(/\r\n?/g, "\n")),
        "",
        `Approve: ${await getReviewUrl(secret, origin, id, "approve")}`,
        `Mark as spam: ${await getReviewUrl(secret, origin, id, "spam")}`,
      ].join("\n"),
    ),
  );

  await env.EMAIL.send({
    from: { name: "ky.fyi guestbook", email: "guestbook@ky.fyi" },
    to: env.GUESTBOOK_NOTIFY_TO,
    subject: "Guestbook entries to review",
    text: sections.join("\n\n---\n\n"),
  });
}
