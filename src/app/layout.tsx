import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BottomNav } from "@/components/layout/BottomNav";
import { NavProgress } from "@/components/layout/NavProgress";
import { ToasterWrapper } from "@/components/layout/ToasterWrapper";
import { AdminNavBanner } from "@/components/admin/AdminNavBanner";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

export const metadata: Metadata = {
  title: "rensth - Sayur dan Pangan Segar dari Petani Lokal",
  description:
    "Marketplace produk segar langsung dari petani lokal. Panen segar hari ini, dikirim terjadwal ke rumah Anda.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  // Jumlah item keranjang untuk navigasi bawah (hanya user login)
  let cartCount = 0;
  if (session?.user?.id) {
    try {
      const cart = await prisma.cart.findFirst({
        where: { userId: session.user.id },
        select: { items: { select: { quantity: true } } },
      });
      cartCount = cart?.items.reduce((s, i) => s + i.quantity, 0) ?? 0;
    } catch {
      /* non-critical */
    }
  }

  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${jakarta.variable} ${bricolage.variable}`}
    >
      <head>
        {/* Deteksi tema sebelum render pertama untuk mencegah kilat */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('tema');if(t==='gelap'||(t===null&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`,
          }}
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col bg-bg text-fg">
        <NavProgress />
        <AdminNavBanner />
        <Navbar user={session?.user} />
        <main className="flex-1 pb-14 md:pb-0">{children}</main>
        <Footer />
        <BottomNav cartCount={cartCount} />
        <ToasterWrapper />
      </body>
    </html>
  );
}
