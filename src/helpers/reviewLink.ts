import { createHmac, timingSafeEqual } from "node:crypto";

export type ReviewAction = "approve" | "spam";

const sign = (secret: string, id: number, action: string) => {
  if (!secret) throw new Error("GUESTBOOK_REVIEW_SECRET is not set");
  return createHmac("sha256", secret)
    .update(`guestbook-review:${id}:${action}`)
    .digest();
};

export const getReviewUrl = (
  secret: string,
  origin: string,
  id: number,
  action: ReviewAction,
) =>
  `${origin}/api/guestbook/review?id=${id}&action=${action}&sig=${sign(secret, id, action).toString("hex")}`;

export function verifyReviewUrl(secret: string, { searchParams }: URL) {
  if (!secret) return null;
  const id = Number(searchParams.get("id"));
  const action = searchParams.get("action") ?? "";
  const signature = Buffer.from(searchParams.get("sig") ?? "", "hex");
  const expected = sign(secret, id, action);
  const isValid =
    signature.length === expected.length &&
    timingSafeEqual(signature, expected);
  return isValid ? { id, isSpam: action === "spam" } : null;
}
