#!/usr/bin/env node
/**
 * scripts/cek-kontras.mjs
 * Hitung rasio kontras WCAG AA untuk pasangan warna semantik.
 * Keluar dengan kode 1 jika ada pasangan di bawah 4.5.
 */
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { join, dirname } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const cssPath = join(__dirname, "../src/app/globals.css");
const css = readFileSync(cssPath, "utf8");

/** Ambil semua --theme-X: #RRGGBB dari blok :root atau .dark */
function parseBlock(block) {
  const map = {};
  const re = /--theme-([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})/g;
  let m;
  while ((m = re.exec(block)) !== null) {
    map[m[1]] = m[2];
  }
  return map;
}

function extractBlock(css, selector) {
  // Cocokkan selector sebagai awal baris / didahului whitespace dan diikuti whitespace lalu {
  const re = new RegExp(`(?:^|\\n)\\s*${selector.replace(".", "\\.")}\\s*\\{`, "");
  const m = re.exec(css);
  if (!m) return "";
  const start = css.indexOf("{", m.index + m[0].lastIndexOf("{"));
  let depth = 0, i = start;
  while (i < css.length) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") { depth--; if (depth === 0) break; }
    i++;
  }
  return css.slice(start + 1, i);
}

const lightBlock = extractBlock(css, ":root");
const darkBlock  = extractBlock(css, ".dark");
const light = parseBlock(lightBlock);
const dark  = parseBlock(darkBlock);

/** Hex → relatif luminansi */
function hexToLum(hex) {
  hex = hex.replace("#", "");
  if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(hex1, hex2) {
  const l1 = hexToLum(hex1), l2 = hexToLum(hex2);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** Pasangan yang diperiksa: [token-teks, token-latar] */
const pairs = [
  ["fg",           "bg"],
  ["fg",           "surface"],
  ["muted",        "bg"],
  ["muted",        "surface"],
  ["primary-fg",   "primary"],
  ["primary",      "bg"],
  ["primary",      "primary-soft"],
  ["promo-fg",     "promo"],
  ["promo-text",   "bg"],
  ["promo-text",   "surface"],
  ["danger",       "bg"],
  ["warning",      "warning-soft"],
  ["danger",       "danger-soft"],
  ["muted",        "surface-2"],
  ["fg",           "primary-soft"],
];

let failed = false;

for (const tema of ["terang", "gelap"]) {
  const tokens = tema === "terang" ? light : dark;
  console.log(`\n── ${tema.toUpperCase()} ─────────────────────────`);
  for (const [fg, bg] of pairs) {
    const hexFg = tokens[fg];
    const hexBg = tokens[bg];
    if (!hexFg || !hexBg) {
      console.warn(`  SKIP   ${fg}/${bg} — token tidak ditemukan`);
      continue;
    }
    const r = contrast(hexFg, hexBg);
    const lulus = r >= 4.5;
    if (!lulus) failed = true;
    console.log(`  ${lulus ? "✓ LULUS" : "✗ GAGAL"} ${fg.padEnd(14)} / ${bg.padEnd(14)} = ${r.toFixed(2)}`);
  }
}

console.log("");
if (failed) {
  console.error("❌  Ada pasangan di bawah 4.5 — perbarui token di globals.css");
  process.exit(1);
} else {
  console.log("✅  Semua pasangan lolos WCAG AA (≥ 4.5)");
}
