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
import { browserTargets, compatibleBrowserCss } from "./build/browser-css";

export default defineConfig({
  plugins: [{
    name: "windows-browser-css",
    enforce: "post",
    transform(code, id) {
      if (!id.split("?")[0]?.endsWith(".css") || !code.includes("@layer")) return;
      return { code: compatibleBrowserCss(code), map: null };
    },
  }],
  vite: {
    // Last Windows 7 Chrome and Windows 7-compatible Firefox ESR.
    build: {
      target: ["chrome109", "firefox115"],
      cssTarget: ["chrome109", "firefox115"],
    },
    css: {
      lightningcss: {
        targets: browserTargets,
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
