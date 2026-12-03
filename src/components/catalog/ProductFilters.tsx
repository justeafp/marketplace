"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Filter, X } from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface SellerOption {
  id: string;
  farmName: string;
}

interface ProductFiltersProps {
  categories: CategoryOption[];
  sellers: SellerOption[];
}

export function ProductFilters({ categories, sellers }: ProductFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentCategory = searchParams.get("kategori") || "";
  const currentSeller = searchParams.get("petani") || "";
  const currentMinPrice = searchParams.get("minHarga") || "";
  const currentMaxPrice = searchParams.get("maxHarga") || "";
  const currentStockOnly = searchParams.get("tersedia") === "true";
  const currentSort = searchParams.get("urut") || "terbaru";
  const currentQuery = searchParams.get("q") || "";

  const [minPrice, setMinPrice] = React.useState(currentMinPrice);
  const [maxPrice, setMaxPrice] = React.useState(currentMaxPrice);
  const [showMobileFilters, setShowMobileFilters] = React.useState(false);

  const applyFilters = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("halaman", "1"); // Reset ke halaman 1 saat filter berubah

    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === "") {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    });

    router.push(`/produk?${params.toString()}`);
  };

  const resetFilters = () => {
    setMinPrice("");
    setMaxPrice("");
    router.push("/produk");
  };

  const hasActiveFilters =
    Boolean(currentCategory) ||
    Boolean(currentSeller) ||
    Boolean(currentMinPrice) ||
    Boolean(currentMaxPrice) ||
    currentStockOnly ||
    Boolean(currentQuery);

  return (
    <div className="w-full">
      {/* Mobile Toggle Button */}
      <div className="md:hidden flex items-center justify-between mb-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowMobileFilters(!showMobileFilters)}
          className="btn-interaktif flex items-center gap-2"
        >
          <Filter className="w-4 h-4" />
          Filter & Urutan
          {hasActiveFilters && (
            <span className="w-2 h-2 rounded-full bg-primary" />
          )}
        </Button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-caption font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            Hapus Filter
          </button>
        )}
      </div>

      {/* Filter Sidebar Container */}
      <div
        className={`bg-surface p-4 rounded-xl border border-line space-y-6 transition-all duration-200 ${
          showMobileFilters ? "block anim-masuk" : "hidden md:block"
        }`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <span className="font-heading font-semibold text-fg text-body">
            Filter Produk
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-caption font-semibold text-primary hover:underline"
            >
              Hapus Semua
            </button>
          )}
        </div>

        {/* Urutan */}
        <div>
          <label
            htmlFor="filter-sort"
            className="block text-caption font-semibold text-fg mb-1.5"
          >
            Urutkan
          </label>
          <select
            id="filter-sort"
            value={currentSort}
            onChange={(e) => applyFilters({ urut: e.target.value })}
            className="w-full h-10 px-3 bg-bg border border-line rounded-[10px] text-body text-fg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="terbaru">Terbaru</option>
            <option value="termurah">Harga Termurah</option>
            <option value="termahal">Harga Termahal</option>
          </select>
        </div>

        {/* Kategori — Chip filter interaktif */}
        <div>
          <span className="block text-caption font-semibold text-fg mb-2">
            Kategori
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyFilters({ kategori: null })}
              className={`btn-interaktif px-3 py-1.5 rounded-full text-caption font-medium transition-colors duration-150 ${
                !currentCategory
                  ? "bg-primary text-primary-fg"
                  : "bg-surface border border-line text-fg hover:bg-surface-2"
              }`}
            >
              Semua
            </button>
            {categories.map((c) => {
              const active = currentCategory === c.slug;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => applyFilters({ kategori: active ? null : c.slug })}
                  className={`btn-interaktif px-3 py-1.5 rounded-full text-caption font-medium transition-colors duration-150 ${
                    active
                      ? "bg-primary text-primary-fg"
                      : "bg-surface border border-line text-fg hover:bg-surface-2"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Petani / Asal Kebun */}
        <div>
          <label
            htmlFor="filter-seller"
            className="block text-caption font-semibold text-fg mb-1.5"
          >
            Asal Petani
          </label>
          <select
            id="filter-seller"
            value={currentSeller}
            onChange={(e) => applyFilters({ petani: e.target.value || null })}
            className="w-full h-10 px-3 bg-bg border border-line rounded-[10px] text-body text-fg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Semua Kebun & Petani</option>
            {sellers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.farmName}
              </option>
            ))}
          </select>
        </div>

        {/* Rentang Harga */}
        <div>
          <span className="block text-caption font-semibold text-fg mb-1.5">
            Rentang Harga (Rp)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Min"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-full h-10 px-2.5 bg-bg border border-line rounded-[10px] text-caption text-fg tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="number"
              placeholder="Maks"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full h-10 px-2.5 bg-bg border border-line rounded-[10px] text-caption text-fg tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              applyFilters({
                minHarga: minPrice || null,
                maxHarga: maxPrice || null,
              })
            }
            className="btn-interaktif mt-2 w-full h-9 rounded-[10px] bg-surface-2 hover:bg-line border border-line text-caption font-medium text-fg transition-colors"
          >
            Terapkan Harga
          </button>
        </div>

        {/* Ketersediaan Stok */}
        <div className="pt-2 border-t border-line">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={currentStockOnly}
              onChange={(e) =>
                applyFilters({
                  tersedia: e.target.checked ? "true" : null,
                })
              }
              className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary"
            />
            <span className="text-body text-fg">
              Hanya stok tersedia
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}
