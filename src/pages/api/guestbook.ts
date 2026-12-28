import { waitUntil } from "cloudflare:workers";
import type { APIRoute } from "astro";
import {
  AUTHOR_MAX_LENGTH,
  CONTENT_MAX_LENGTH,
  NOTECARD_THEMES,
} from "../../components/Guestbook/constants";
import { insertGuestbookEntry } from "../../db/queries/insert";
import { hasRecentEntryFromIp } from "../../db/queries/select";
import { notifyPendingEntries } from "../../helpers/notifyGuestbook";

export const prerender = false;

const isHttpUrl = (url: string) =>
  ["http:", "https:"].includes(URL.parse(url)?.protocol ?? "");

const invalid = () =>
  Response.json({ error: "Invalid request" }, { status: 400 });

export const POST = (async ({ request, clientAddress }) => {
  const formData = await request.formData().catch(() => null);
  if (!formData) return invalid();

  const rawAuthor = formData.get("author");
  const content = formData.get("content");
  const url = formData.get("url");
  const theme = formData.get("theme");
  const honeypot = formData.get("special");

  if (
    honeypot ||
    typeof rawAuthor !== "string" ||
    typeof content !== "string" ||
    content.length > CONTENT_MAX_LENGTH ||
    typeof url !== "string" ||
    (url && !isHttpUrl(url)) ||
    typeof theme !== "string"
  ) {
    return invalid();
  }

  const author = rawAuthor.trim();
  const themeNum = Number.parseInt(theme, 10);
  if (
    !author ||
    author.length > AUTHOR_MAX_LENGTH ||
    !(themeNum in NOTECARD_THEMES)
  ) {
    return invalid();
  }

  if (clientAddress && (await hasRecentEntryFromIp(clientAddress))) {
    return Response.json(
      { error: "Only one submission per day" },
      { status: 429 },
    );
  }

  await insertGuestbookEntry({
    author,
    content,
    url: url || undefined,
    theme: themeNum,
    ip: clientAddress || undefined,
  });

  waitUntil(
    notifyPendingEntries(new URL(request.url).origin).catch((error) =>
      console.error("Guestbook notification failed", error),
    ),
  );

  return Response.json({ success: true }, { status: 201 });
}) satisfies APIRoute;

export const ALL = (() =>
  Response.json(
    { error: "Method not allowed" },
    { status: 405 },
  )) satisfies APIRoute;
