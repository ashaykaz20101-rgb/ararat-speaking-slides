import { describe, expect, it } from "vitest";
import postcss from "postcss";
import { compatibleBrowserCss } from "../../build/browser-css";

describe("Windows 7 browser styles", () => {
  it("provides Chrome 109 palette colors and flattens nested text rules", () => {
    const css = compatibleBrowserCss(`
      :root { --paper: oklch(0.975 0.012 80); --ink: oklch(0.21 0.04 255); --apricot: oklch(0.77 0.15 60); }
      .title { color: var(--paper); & strong { color: var(--apricot); } }
    `);
    expect(css).toMatch(/--paper:\s*#[\da-f]+/i);
    expect(css).toContain(".title strong");
    expect(css).not.toContain("& strong");
  });

  it("lowers translucent theme colors, aliases, gradients and dynamic slide edges", () => {
    const css = compatibleBrowserCss(`
      :root { --ink: #102030; --foreground: var(--ink); --paper: #fff; --apricot: #ff9900;
        --gradient: linear-gradient(color-mix(in oklab, var(--ink) 50%, transparent), transparent); }
      .card { background: var(--ink); @supports (color: color-mix(in lab, red, red)) {
        background: color-mix(in oklab, var(--foreground) 50%, transparent); } }
      .edge { background: linear-gradient(var(--slide-bg), color-mix(in oklab, var(--slide-bg) 0%, transparent)); }
      .sweep { background: color-mix(in oklab, var(--sweep, var(--paper)) 12%, transparent); }
    `);
    expect(css).not.toContain("color-mix(");
    expect(css).toContain("var(--slide-bg)");
    expect(css).toContain("var(--sweep-rgb");
    expect(css).toContain("--paper-rgb: 255 255 255");
    const declarations: string[] = [];
    postcss.parse(css).walkDecls("background", (decl) => { declarations.push(decl.value); });
    expect(declarations).toContain("#10203080");
  });
});