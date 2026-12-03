import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OrderStatus } from "@/lib/order";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    notFound();
  }

  const perluDicek = await prisma.order.count({
    where: { status: OrderStatus.MENUNGGU_PEMBAYARAN, paymentMarkedAt: { not: null } },
  });

  return (
    <div className="flex min-h-dvh flex-col bg-bg lg:flex-row">
      <AdminSidebar perluDicek={perluDicek} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}