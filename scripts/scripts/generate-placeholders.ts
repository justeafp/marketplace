import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<": return "&lt;";
      case ">": return "&gt;";
      case "&": return "&amp;";
      case "'": return "&apos;";
      case '"': return "&quot;";
      default: return c;
    }
  });
}

function generateSvg(title: string, subtitle: string): string {
  const safeTitle = escapeXml(title);
  const safeSub = escapeXml(subtitle);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <rect width="400" height="400" fill="#F4EFE6" rx="16"/>
  <rect x="20" y="20" width="360" height="360" fill="none" stroke="#E4DED2" stroke-width="2" rx="12" stroke-dasharray="6 6"/>
  <circle cx="200" cy="180" r="52" fill="#E8E1D5"/>
  <path d="M175 180 C175 155, 200 145, 200 145 C200 145, 225 155, 225 180 C225 198, 210 205, 200 205 C190 205, 175 198, 175 180 Z" fill="#1F4D2B" fill-opacity="0.85"/>
  <text x="200" y="265" font-family="sans-serif" font-size="16" font-weight="600" fill="#1B1B18" text-anchor="middle">${safeTitle}</text>
  <text x="200" y="290" font-family="sans-serif" font-size="13" fill="#6B6960" text-anchor="middle">${safeSub}</text>
</svg>`;
}

async function main() {
  const dir = path.join(process.cwd(), "public", "images", "placeholders");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(path.join(dir, "default.svg"), generateSvg("Produk Segar", "rensth marketplace"));

  const prods = await prisma.product.findMany({ select: { slug: true, name: true } });
  for (const p of prods) {
    fs.writeFileSync(path.join(dir, `${p.slug}.svg`), generateSvg(p.name, "Hasil Petani Lokal"));
  }

  const bundles = await prisma.bundle.findMany({ select: { slug: true, name: true } });
  for (const b of bundles) {
    fs.writeFileSync(path.join(dir, `${b.slug}.svg`), generateSvg(b.name, "Paket Hemat"));
  }

  console.log(`Berhasil membuat ${prods.length + bundles.length + 1} file placeholder SVG.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
