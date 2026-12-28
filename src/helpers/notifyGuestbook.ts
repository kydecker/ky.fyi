import { env } from "cloudflare:workers";
import { getPendingEntries } from "../db/queries/select";
import { getReviewUrl, type ReviewAction } from "./reviewLink";

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");

const link = (url: string, label: string) =>
  `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;

export async function notifyPendingEntries(origin: string) {
  const entries = await getPendingEntries();
  if (entries.length === 0) return;

  const reviewUrl = (id: number, action: ReviewAction) =>
    getReviewUrl(env.GUESTBOOK_REVIEW_SECRET, origin, id, action);

  const sections = entries.map(
    ({ id, author, url, content }) => `
<blockquote style="white-space: pre-wrap">${escapeHtml(content)}</blockquote>
<p>${escapeHtml(author)}${url ? ` (${link(url, url)})` : ""}</p>
<p>${link(reviewUrl(id, "approve"), "Approve")} | ${link(reviewUrl(id, "spam"), "Mark as spam")}</p>`,
  );

  await env.EMAIL.send({
    from: { name: "ky.fyi guestbook", email: "guestbook@ky.fyi" },
    to: env.GUESTBOOK_NOTIFY_TO,
    subject: "Guestbook entries to review",
    html: sections.join("\n<hr>"),
  });
}
