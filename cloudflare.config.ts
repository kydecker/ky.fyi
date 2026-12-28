import { bindings, defineConfig } from "cf/config";

export const GUESTBOOK_DB_ID = "6d727414-70fc-4836-84c5-9e08b6ce2565";

export default defineConfig({
  worker: {
    name: "ky",
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
    compatibilityDate: "2026-05-10",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "drop-trailing-slash",
    },
    env: {
      GUESTBOOK_DB: bindings.d1({
        name: "guestbook",
        id: GUESTBOOK_DB_ID,
      }),
      EMAIL: bindings.sendEmail(),
      GUESTBOOK_NOTIFY_TO: bindings.secret(),
      GUESTBOOK_REVIEW_SECRET: bindings.secret(),
    },
  },
});
