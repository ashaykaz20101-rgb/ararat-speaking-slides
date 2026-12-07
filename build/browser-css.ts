import postcss from "postcss";
import { transform } from "lightningcss";

export const browserTargets = { chrome: 109 << 16, firefox: 115 << 16 };

/** Resolve the fixed theme palette, but retain runtime slide-tone variables. */
export function compatibleBrowserCss(css: string): string {
  const root = postcss.parse(css);
  const tokens = new Map<string, string>();
  root.walkRules((rule) => {
    if (!rule.selector.split(",").some((s) => [":root", ":host"].includes(s.trim()))) return;
    rule.walkDecls((decl) => {
      if (decl.prop.startsWith("--") && !tokens.has(decl.prop)) tokens.set(decl.prop, decl.value);
    });
  });

  const palette = new Map<string, string>();
  function channels(token: string, visited = new Set<string>()): string | undefined {
    if (palette.has(token)) return palette.get(token);
    if (visited.has(token)) return undefined;
    visited.add(token);
    const value = tokens.get(token);
    if (!value) return undefined;
    const alias = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
    if (alias) return channels(alias, visited);
    if (!/^(#[\da-f]+|oklch\(|oklab\(|rgb\(|white$|black$)/i.test(value)) return undefined;
    const result = transform({
      filename: "palette.css",
      code: Buffer.from(`.palette { color: ${value}; }`),
      targets: browserTargets,
    }).code.toString();
    const hex = /color:\s*#([\da-f]{3,8})\b/i.exec(result)?.[1];
    if (!hex) return undefined;
    const full = hex.length === 3 || hex.length === 4 ? [...hex].map((c) => c + c).join("") : hex;
    const rgb = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).join(" ");
    palette.set(token, rgb);
    return rgb;
  }

  root.walkDecls((decl) => {
    // Mixing a color with transparent only changes alpha. Chrome 109 cannot
    // evaluate color-mix with custom properties, even after CSS transpilation.
    decl.value = decl.value.replace(
      /color-mix\(in (?:oklab|lab|srgb),\s*var\((--[\w-]+)\)\s*([\d.]+)%,\s*transparent\)/g,
      (match, token: string, amount: string) => {
        if (Number(amount) === 0) return "transparent";
        const rgb = channels(token);
        return rgb ? `rgb(${rgb} / ${Number(amount) / 100})` : match;
      },
    );
    decl.value = decl.value.replace(
      /color-mix\(in oklab,\s*var\(--sweep,\s*var\(--paper\)\)\s*12%,\s*transparent\)/g,
      "rgb(var(--sweep-rgb, var(--paper-rgb)) / 0.12)",
    );
  });
  const paper = channels("--paper");
  const apricot = channels("--apricot");
  if (paper && apricot) {
    const rule = postcss.rule({ selector: ":root" });
    rule.append({ prop: "--paper-rgb", value: paper }, { prop: "--apricot-rgb", value: apricot });
    root.append(rule);
  }
  root.walkAtRules("supports", (rule) => {
    if (rule.params.includes("color-mix(") && !rule.nodes?.some((node) => node.toString().includes("color-mix("))) {
      rule.params = "(color: rgb(0 0 0 / 0.5))";
    }
  });
  return transform({ filename: "browser.css", code: Buffer.from(root.toString()), targets: browserTargets }).code.toString();
}