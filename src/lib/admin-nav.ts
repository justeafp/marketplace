export interface AdminNavItem {
  label: string;
  href: string;
  /** Kunci ikon di ICONS di AdminSidebar. */
  icon:
    | "Package"
    | "ClipboardList"
    | "SlidersHorizontal"
    | "ShoppingBag"
    | "UserCog"
    | "Users";
  /** Jika true, hanya exact match (tanpa prefix). Default false. */
  exact?: boolean;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

// Satu sumber kebenaran untuk menu admin.
export const adminNav: AdminNavGroup[] = [
  {
    label: "Toko",
    items: [
      { label: "Ringkasan Panel", href: "/admin", icon: "Package", exact: true },
      { label: "Pesanan Pelanggan", href: "/admin/pesanan", icon: "ClipboardList" },
    ],
  },
  {
    label: "Katalog",
    items: [
      { label: "Produk", href: "/admin/produk", icon: "ShoppingBag" },
      { label: "Petani", href: "/admin/petani", icon: "UserCog" },
    ],
  },
  {
    label: "Sistem",
    items: [
      { label: "Pengguna", href: "/admin/users", icon: "Users" },
    ],
  },
  {
    label: "Pengaturan",
    items: [{ label: "Pengiriman", href: "/admin/pengiriman", icon: "SlidersHorizontal" }],
  },
];