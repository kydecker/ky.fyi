import { bindings, defineConfig } from "cf/config";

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
        id: "6d727414-70fc-4836-84c5-9e08b6ce2565",
      }),
    },
  },
});
