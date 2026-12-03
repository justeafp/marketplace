#!/usr/bin/env node
/**
 * scripts/peta.mjs (Node.js murni)
 * Menghasilkan docs/PETA-OTOMATIS.md dan opsi --cek untuk verifikasi path di docs/PETA.md
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const isCheckMode = process.argv.includes("--cek");

if (isCheckMode) {
  runCheck();
} else {
  generateMap();
}

function runCheck() {
  const petaPath = path.join(rootDir, "docs", "PETA.md");
  if (!fs.existsSync(petaPath)) {
    console.error("docs/PETA.md tidak ditemukan.");
    process.exit(1);
  }

  const content = fs.readFileSync(petaPath, "utf-8");
  const regex = /\b(src\/|app\/|prisma\/|scripts\/|docs\/)[a-zA-Z0-9_\-\.\/\[\]]+/g;
  const matches = new Set(content.match(regex) || []);

  const missing = [];
  for (const m of matches) {
    const cleanPath = m.replace(/[),;:`'".]+$/, "");
    const fullPath = path.join(rootDir, cleanPath);
    if (!fs.existsSync(fullPath)) {
      missing.push(cleanPath);
    }
  }

  if (missing.length > 0) {
    console.error("Path yang disebutkan di docs/PETA.md tetapi TIDAK ADA di disk:");
    missing.forEach((p) => console.error(" - " + p));
    process.exit(1);
  } else {
    console.log("OK: Semua path di docs/PETA.md valid dan ditemukan di disk.");
  }
}

function generateMap() {
  let output = "# Dibuat otomatis, jangan diedit\n\n";

  // 1. RUTE APP
  output += "## 1. Rute Aplikasi (App Router)\n";
  const appDir = path.join(rootDir, "src", "app");
  const routes = [];

  function scanApp(dir, currentRoute = "") {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    let hasPage = false;
    let hasRoute = false;
    let hasLoading = false;

    for (const ent of entries) {
      if (ent.isFile()) {
        if (ent.name === "page.tsx" || ent.name === "page.ts") hasPage = true;
        if (ent.name === "route.ts" || ent.name === "route.js") hasRoute = true;
        if (ent.name === "loading.tsx" || ent.name === "loading.ts") hasLoading = true;
      }
    }

    if (hasPage) {
      routes.push({
        url: currentRoute === "" ? "/" : currentRoute,
        type: "Halaman",
        loading: hasLoading ? "Ada loading.tsx" : "Tanpa loading.tsx",
      });
    } else if (hasRoute) {
      routes.push({
        url: currentRoute === "" ? "/" : currentRoute,
        type: "API Route",
        loading: "-",
      });
    }

    for (const ent of entries) {
      if (ent.isDirectory()) {
        const nextRoute = currentRoute + "/" + ent.name;
        scanApp(path.join(dir, ent.name), nextRoute);
      }
    }
  }

  scanApp(appDir);
  routes.sort((a, b) => a.url.localeCompare(b.url));

  output += "| URL | Tipe | Loading Skeleton |\n";
  output += "| --- | --- | --- |\n";
  for (const r of routes) {
    output += `| \`${r.url}\` | ${r.type} | ${r.loading} |\n`;
  }
  output += "\n";

  // 2. MODEL PRISMA
  output += "## 2. Model & Enum Prisma\n";
  const schemaPath = path.join(rootDir, "prisma", "schema.prisma");
  if (fs.existsSync(schemaPath)) {
    const schemaContent = fs.readFileSync(schemaPath, "utf-8");
    const modelMatches = schemaContent.match(/model\s+(\w+)\s+\{([^}]+)\}/g) || [];

    for (const m of modelMatches.sort()) {
      const nameMatch = m.match(/model\s+(\w+)/);
      if (!nameMatch) continue;
      const modelName = nameMatch[1];
      output += `### Model: \`${modelName}\`\n`;

      const lines = m
        .split("\n")
        .slice(1, -1)
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith("@@") && !l.startsWith("//"));

      output += "| Field | Tipe | Keterangan |\n";
      output += "| --- | --- | --- |\n";
      for (const line of lines) {
        const parts = line.split(/\s+/);
        if (parts.length >= 2) {
          const field = parts[0];
          const type = parts[1];
          const rest = parts.slice(2).join(" ");
          output += `| \`${field}\` | \`${type}\` | ${rest ? "`" + rest.replace(/\|/g, "\\|") + "`" : "-"} |\n`;
        }
      }
      output += "\n";
    }
  }

  // 3. VARIABEL ENV DARI .env.example
  output += "## 3. Variabel Lingkungan (.env.example)\n";
  const envExamplePath = path.join(rootDir, ".env.example");
  if (fs.existsSync(envExamplePath)) {
    const envContent = fs.readFileSync(envExamplePath, "utf-8");
    const lines = envContent.split("\n");
    let lastComment = "";

    output += "| Variabel | Nilai Contoh | Keterangan |\n";
    output += "| --- | --- | --- |\n";

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("#")) {
        lastComment = trimmed.replace(/^#\s*/, "");
      } else if (trimmed.includes("=")) {
        const [k, ...vParts] = trimmed.split("=");
        const key = k.trim();
        const val = vParts.join("=").trim();
        output += `| \`${key}\` | \`${val}\` | ${lastComment || "-"} |\n`;
        lastComment = "";
      }
    }
    output += "\n";
  }

  // 4. SCRIPT PACKAGE.JSON
  output += "## 4. Perintah Package.json\n";
  const pkgPath = path.join(rootDir, "package.json");
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    const scripts = pkg.scripts || {};
    output += "| Script | Perintah |\n";
    output += "| --- | --- |\n";
    for (const [s, cmd] of Object.entries(scripts).sort()) {
      output += `| \`npm run ${s}\` | \`${cmd}\` |\n`;
    }
    output += "\n";
  }

  // 5. NAMA EXPORT PER FILE DI src/lib & src/components
  output += "## 5. Export per Berkas (src/lib & src/components)\n";

  function scanExports(dir, relPath = "") {
    if (!fs.existsSync(dir)) return [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    let list = [];

    for (const ent of entries) {
      const curRel = path.join(relPath, ent.name);
      if (ent.isDirectory()) {
        list = list.concat(scanExports(path.join(dir, ent.name), curRel));
      } else if (ent.isFile() && (ent.name.endsWith(".ts") || ent.name.endsWith(".tsx"))) {
        const fileContent = fs.readFileSync(path.join(dir, ent.name), "utf-8");
        const exports = [];

        // Deteksi named exports
        const namedRegex = /export\s+(const|function|class|type|interface|enum)\s+([a-zA-Z0-9_]+)/g;
        let nm;
        while ((nm = namedRegex.exec(fileContent)) !== null) {
          exports.push(nm[2]);
        }

        // Deteksi default export
        if (/export\s+default\s+/.test(fileContent)) {
          exports.push("default");
        }

        const normalizedRel = curRel.replace(/\\/g, "/");
        list.push({ file: normalizedRel, exports: exports.sort() });
      }
    }
    return list;
  }

  const allExports = [
    ...scanExports(path.join(rootDir, "src", "lib"), "src/lib"),
    ...scanExports(path.join(rootDir, "src", "components"), "src/components"),
  ].sort((a, b) => a.file.localeCompare(b.file));

  output += "| Berkas | Export |\n";
  output += "| --- | --- |\n";
  for (const item of allExports) {
    const expStr = item.exports.length > 0 ? item.exports.map((e) => `\`${e}\``).join(", ") : "-";
    output += `| \`${item.file}\` | ${expStr} |\n`;
  }

  const outputPath = path.join(rootDir, "docs", "PETA-OTOMATIS.md");
  fs.writeFileSync(outputPath, output, "utf-8");
  console.log("Berhasil menghasilkan docs/PETA-OTOMATIS.md");
}
