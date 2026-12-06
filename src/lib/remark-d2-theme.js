import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Remark plugin that themes ```d2 code blocks with the site palette. Must run
 * before astro-d2. Diagrams loaded via the `src` attribute are not themed.
 *
 * - Prepends D2 theme overrides. Colours are read from the `--color-*` custom
 *   properties in src/styles/global.css; intermediate tones are mixed from them.
 * - Replaces `icon: ./<path>.svg` (relative to the Markdown file) with the SVG
 *   as a data URI.
 * - Resolves `var(--color-*)` in both D2 source and icons to the palette.
 */

const css = readFileSync(new URL("../styles/global.css", import.meta.url), "utf8");
const colors = Object.fromEntries(
  [...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map(([, name, hex]) => [name, hex]),
);

function color(name) {
  if (!colors[name]) throw new Error(`remark-d2-theme: --color-${name} not found in global.css`);
  return colors[name];
}

/** Mix hex colour `a` towards `b` by `t` (0 = a, 1 = b). */
function mix(a, b, t) {
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [ca, cb] = [channels(a), channels(b)];
  return `#${ca
    .map((c, i) => Math.round(c + (cb[i] - c) * t).toString(16).padStart(2, "0"))
    .join("")}`;
}

const c = Object.fromEntries(
  ["background", "surface", "surface-strong", "text", "muted", "border", "link", "link-hover"].map(
    (name) => [name, color(name)],
  ),
);

const palette = {
  N1: c.text,
  N2: c.muted, // secondary text, edge labels
  N3: mix(c.muted, c.border, 1 / 3),
  N4: mix(c.muted, c.border, 2 / 3),
  N5: c.border,
  N6: c["surface-strong"],
  N7: c.background,
  B1: c.link, // strokes
  B2: mix(c.link, c.background, 0.2),
  B3: mix(c.link, c.background, 0.5),
  B4: mix(c["surface-strong"], c.border, 0.5), // container fill
  B5: c["surface-strong"], // nested container fill
  B6: c.surface, // shape fill
  AA2: c["link-hover"],
  AA4: mix(c["link-hover"], c.background, 0.7),
  AA5: mix(c["link-hover"], c.background, 0.85),
  AB4: mix(c.link, c.background, 0.8),
  AB5: mix(c.link, c.background, 0.9),
};

const overrides = Object.entries(palette)
  .map(([key, value]) => `      ${key}: "${value}"`)
  .join("\n");

const preamble = `vars: {
  d2-config: {
    theme-overrides: {
${overrides}
    }
  }
}
`;

const resolveColors = (text, quote = "") =>
  text.replace(/var\(--color-([\w-]+)\)/g, (_, name) => `${quote}${color(name)}${quote}`);

function icon(svgPath) {
  const svg = resolveColors(readFileSync(svgPath, "utf8"));
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function transform(node, dir) {
  if (node.type === "code" && node.lang === "d2") {
    const source = resolveColors(node.value, '"').replace(
      /(icon:\s*)(\.{1,2}\/[^\s;}]+\.svg)/g,
      (_, prefix, relPath) => `${prefix}"${icon(path.resolve(dir, relPath))}"`,
    );
    node.value = `${preamble}${source}`;
    return;
  }
  node.children?.forEach((child) => transform(child, dir));
}

export default function remarkD2Theme() {
  return (tree, file) => transform(tree, path.dirname(file.path));
}
