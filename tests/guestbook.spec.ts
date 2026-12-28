import { execFileSync } from "node:child_process";
import { randomInt, randomUUID } from "node:crypto";
import { type APIRequestContext, expect, test } from "@playwright/test";
import { GUESTBOOK_DB_ID } from "../cloudflare.config";
import {
  getReviewUrl,
  type ReviewAction,
  verifyReviewUrl,
} from "../src/helpers/reviewLink";
import { REVIEW_SECRET } from "./constants";

test.describe.configure({ mode: "serial" });

const ORIGIN = "http://localhost:4321";

const query = <T>(sql: string): T[] => {
  const output = execFileSync(
    "pnpm",
    // biome-ignore format: one command
    ["exec", "cf", "d1", "raw", GUESTBOOK_DB_ID, "--local", "--quiet", "--sql", sql],
    { encoding: "utf8" },
  );
  const [{ results }] = JSON.parse(output);
  return results.rows.map((row: unknown[]) =>
    Object.fromEntries(
      results.columns.map((column: string, i: number) => [column, row[i]]),
    ),
  );
};

const getEntry = (author: string) =>
  query<{ id: number; isSpam: number | null }>(
    `SELECT id, isSpam FROM guestbook WHERE author = '${author}'`,
  )[0];

const getCount = () =>
  query<{ visible: number }>("SELECT visible FROM guestbook_stats")[0].visible;

const submit = async (
  request: APIRequestContext,
  fields: Record<string, string> = {},
) => {
  const author = `test-${randomUUID().slice(0, 20)}`;
  const response = await request.post("/api/guestbook", {
    headers: {
      Origin: ORIGIN,
      "CF-Connecting-IP": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`,
    },
    multipart: { author, content: "Hello", url: "", theme: "1", ...fields },
  });
  return { author, response };
};

const createPending = async (
  request: APIRequestContext,
  fields?: Record<string, string>,
) => {
  const { author, response } = await submit(request, fields);
  expect(response.status()).toBe(201);
  const entry = getEntry(author);
  expect(entry.isSpam).toBeNull();
  return { author, id: entry.id };
};

const reviewUrl = (id: number, action: ReviewAction) =>
  getReviewUrl(REVIEW_SECRET, ORIGIN, id, action);

test("holds entries, then publishes on approval", async ({ page, request }) => {
  const count = getCount();
  const content = '<a href="https://example.com">hi</a>';
  const { author, id } = await createPending(request, { content });
  const approve = await reviewUrl(id, "approve");

  await page.goto("/guestbook");
  await expect(page.getByText("A second note.")).toBeVisible();
  await expect(page.getByText(author)).toHaveCount(0);
  expect(getCount()).toBe(count);

  const response = await request.get(approve);
  expect(await response.text()).toBe("Entry approved.");
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(getEntry(author).isSpam).toBe(0);
  expect(getCount()).toBe(count + 1);

  await page.goto("/guestbook");
  const card = page.locator(".notecard", { hasText: author });
  await expect(card.getByText(content)).toBeVisible();

  for (const action of ["approve", "spam"] as const) {
    const used = await request.get(await reviewUrl(id, action));
    expect(await used.text()).toContain("already been reviewed");
  }
  expect(getEntry(author).isSpam).toBe(0);
});

test("marking as spam keeps an entry hidden", async ({ request }) => {
  const count = getCount();
  const { author, id } = await createPending(request);
  const response = await request.get(await reviewUrl(id, "spam"));
  expect(await response.text()).toBe("Entry marked as spam.");
  expect(getEntry(author).isSpam).toBe(1);
  expect(getCount()).toBe(count);
});

test("simultaneous decisions save only one", async ({ request }) => {
  const { id } = await createPending(request);
  const urls = [await reviewUrl(id, "approve"), await reviewUrl(id, "spam")];
  const bodies = await Promise.all(
    urls.map(async (url) => (await request.get(url)).text()),
  );
  const used = bodies.filter((body) => body.includes("already been reviewed"));
  expect(used).toHaveLength(1);
});

test("denies altered links and HEAD requests", async ({ request }) => {
  const { author, id } = await createPending(request);
  const valid = await reviewUrl(id, "approve");

  for (const [key, value] of [
    ["id", String(id + 1)],
    ["action", "spam"],
    ["sig", "00"],
  ]) {
    const url = new URL(valid);
    url.searchParams.set(key, value);
    expect((await request.get(url.href)).status()).toBe(403);
  }
  expect((await request.head(valid)).status()).toBe(405);
  expect(getEntry(author).isSpam).toBeNull();
  expect(await verifyReviewUrl("", new URL(valid))).toBeNull();
});

test("rejects URLs that are not http(s)", async ({ request }) => {
  const { author, response } = await submit(request, {
    url: "javascript:alert(1)",
  });
  expect(response.status()).toBe(400);
  expect(getEntry(author)).toBeUndefined();
});

test("composer confirms that a note is held", async ({ page }) => {
  await page.route("**/api/guestbook", (route) =>
    route.fulfill({ status: 201, json: { success: true } }),
  );
  await page.goto("/guestbook");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Message").fill("Hello");
  await page.getByLabel("Your name").fill("Tester");
  await page.locator('main button[type="submit"]').click();
  await expect(page.getByRole("status")).toHaveText(
    "Thanks! Your note will appear once approved.",
  );
});
