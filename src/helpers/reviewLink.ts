export type ReviewAction = "approve" | "spam";

const encoder = new TextEncoder();

const getKey = (secret: string) => {
  if (!secret) throw new Error("GUESTBOOK_REVIEW_SECRET is not set");
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
};

const getMessage = (id: number, action: ReviewAction) =>
  encoder.encode(`guestbook-review:${id}:${action}`);

export async function getReviewUrl(
  secret: string,
  origin: string,
  id: number,
  action: ReviewAction,
) {
  const signature = await crypto.subtle.sign(
    "HMAC",
    await getKey(secret),
    getMessage(id, action),
  );
  const url = new URL("/api/guestbook/review", origin);
  url.searchParams.set("id", String(id));
  url.searchParams.set("action", action);
  url.searchParams.set("sig", Buffer.from(signature).toString("hex"));
  return url.href;
}

/** Returns the signed review, or null if the link or secret is invalid. */
export async function verifyReviewUrl(secret: string, url: URL) {
  const id = Number(url.searchParams.get("id"));
  const action = url.searchParams.get("action");
  const signature = url.searchParams.get("sig");

  if (
    !secret ||
    !signature ||
    !Number.isSafeInteger(id) ||
    (action !== "approve" && action !== "spam")
  ) {
    return null;
  }

  const isValid = await crypto.subtle.verify(
    "HMAC",
    await getKey(secret),
    Buffer.from(signature, "hex"),
    getMessage(id, action),
  );
  return isValid ? { id, action } : null;
}
