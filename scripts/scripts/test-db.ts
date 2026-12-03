import { execSync } from "child_process";
import { copyFileSync, mkdirSync } from "fs";
import path from "path";

const testDb = process.env.DATABASE_URL_TEST;

if (!testDb || !testDb.trim()) {
  console.log("DATABASE_URL_TEST tidak disetel. Menjalankan unit test standar tanpa DB integration...");
  execSync("node scripts/vitest-safe.mjs run", { stdio: "inherit" });
} else {
  console.log(`Menyiapkan database uji (${testDb})...`);
  try {
    // Prisma CLI selalu memakai DATABASE_URL dari .env (dev.db), jadi sinkronkan
    // skema ke dev.db lalu salin file-nya ke lokasi DATABASE_URL_TEST agar tabel tersedia.
    execSync("npx prisma db push --skip-generate", { stdio: "inherit" });

    const url = testDb.replace(/^file:/, "");
    const schemaDir = path.join(__dirname, "..", "prisma");
    const target = path.isAbsolute(url)
      ? url
      : path.resolve(schemaDir, url.replace(/^\.\//, ""));
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(schemaDir, "dev.db"), target);

    console.log("Menjalankan seluruh pengujian Vitest...");
    execSync("node scripts/vitest-safe.mjs run", { stdio: "inherit" });
  } catch (err) {
    console.error("Pengujian database gagal:", err);
    process.exit(1);
  }
}
