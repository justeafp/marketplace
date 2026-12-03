#!/usr/bin/env node
/**
 * Pembungkus vitest untuk Windows.
 *
 * Bug vitest di Windows (github.com/vitest-dev/vitest/issues/11872): jika
 * huruf drive pada cwd/entry berbeda kapitalnya (misal c:\ vs C:\), vitest
 * memuat dua instance runtime-nya sendiri sehingga setiap suite gagal dengan
 * "Cannot read properties of undefined (reading 'config')".
 *
 * Pembungkus ini menjalankan vitest ulang dengan huruf drive kapital pada
 * root proyek dan cwd agar identitas modul konsisten. Di platform lain
 * atau saat drive sudah kapital, perilaku sama persis dengan `vitest`.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

let root = path.resolve(here, "..");
let cwd = process.cwd();

if (process.platform === "win32") {
  root = root.replace(/^[a-z]:/, (m) => m.toUpperCase());
  cwd = cwd.replace(/^[a-z]:/, (m) => m.toUpperCase());
}

const vitestBin = path.join(root, "node_modules", "vitest", "vitest.mjs");
const args = process.argv.slice(2);
// Tanpa argumen, jalankan sekali (bukan watch) agar sama dengan `vitest run`.
const result = spawnSync(process.execPath, [vitestBin, ...(args.length ? args : ["run"])], {
  cwd,
  stdio: "inherit",
  env: process.env,
});

process.exit(result.status ?? 1);
