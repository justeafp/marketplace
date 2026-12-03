import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  if (!email || !email.trim()) {
    console.error("Gunakan: tsx scripts/jadikan-admin.ts <email>");
    process.exit(1);
  }

  const cleanEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: cleanEmail },
  });

  if (!user) {
    console.error(`Error: Pengguna dengan email "${cleanEmail}" tidak ditemukan di database.`);
    process.exit(1);
  }

  const updated = await prisma.user.update({
    where: { email: cleanEmail },
    data: { role: "ADMIN" },
  });

  console.log(`Berhasil: Pengguna ${updated.name || updated.email} kini memiliki peran ADMIN.`);
}

main()
  .catch((err) => {
    console.error("Gagal mengubah peran admin:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
