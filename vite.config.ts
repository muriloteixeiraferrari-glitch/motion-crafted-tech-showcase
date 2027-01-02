// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";
import path from "node:path";

// `vite build --mode cloudflare` targets the store's own Cloudflare account and Supabase project (.env.cloudflare).
const configureFor = (cloudflare: boolean) => defineConfig({
  // Nitro accepts `cloudflare.wrangler`; the wrapper's types do not list it yet.
  ...(cloudflare ? { nitro: { preset: "cloudflare-module", cloudflare: { wrangler: {
    name: "unnixa",
    compatibility_date: "2026-12-31",
    workers_dev: true,
    keep_vars: true,
    observability: { enabled: true },
    vars: {
      STOCK_SOURCE: "store",
      SUPABASE_URL: process.env["SUPABASE_URL"] ?? "",
      SUPABASE_PUBLISHABLE_KEY: process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "",
    },
  } } as object } } : {}),
  vite: {
    resolve: {
      alias: [
        { find: "entities/lib/decode.js", replacement: path.resolve("node_modules/entities/lib/decode.js") },
        { find: "entities/lib/encode.js", replacement: path.resolve("node_modules/entities/lib/encode.js") },
        { find: /^entities$/, replacement: path.resolve("node_modules/entities") },
      ],
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    pages: [{ path: "/" }],
    // On the store's own Cloudflare every page is rendered per request, so stock is never frozen at build time.
    prerender: { enabled: !cloudflare, autoStaticPathsDiscovery: false },
  },
});

export default async (env: Parameters<ReturnType<typeof configureFor>>[0]) => {
  // Server-only values stay in process.env, never in client define replacements.
  Object.assign(process.env, loadEnv(env.mode, process.cwd(), ""));
  return configureFor(env.mode === "cloudflare")(env);
};
