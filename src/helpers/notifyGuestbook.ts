import { env } from "cloudflare:workers";
import { getPendingEntries } from "../db/queries/select";
import { getReviewUrl, type ReviewAction } from "./reviewLink";

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

export async function notifyPendingEntries(origin: string) {
  const entries = await getPendingEntries();
  if (entries.length === 0) return;

  const link = (id: number, action: ReviewAction, label: string) =>
    `<a href="${escapeHtml(getReviewUrl(env.GUESTBOOK_REVIEW_SECRET, origin, id, action))}">${label}</a>`;

  const sections = entries.map(
    ({ id, author, url, content }) => `
<blockquote style="white-space: pre-wrap">${escapeHtml(content)}</blockquote>
<p>${escapeHtml(author + (url ? ` (${url})` : ""))}</p>
<p>${link(id, "approve", "Approve")} | ${link(id, "spam", "Mark as spam")}</p>`,
  );

  await env.EMAIL.send({
    from: { name: "ky.fyi guestbook", email: "guestbook@ky.fyi" },
    to: env.GUESTBOOK_NOTIFY_TO,
    subject: "Guestbook entries to review",
    html: sections.join("\n<hr>"),
  });
}
