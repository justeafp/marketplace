"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { formatRupiah, formatIsiPaket } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { Trash2, Plus, Minus, ArrowRight, MessageSquare } from "lucide-react";
import {
  updateCartItemQuantityAction,
  updateCartItemNotesAction,
  removeCartItemAction,
} from "@/app/actions/cart";
import { notify } from "@/lib/notify";

interface CartItemData {
  id: string;
  quantity: number;
  notes: string | null;
  variant?: {
    id: string;
    unit: string;
    unitWeight: number;
    price: number;
    stock: number;
    product: {
      name: string;
      slug: string;
      imageUrl: string;
      isPromo: boolean;
      promoPercent: number;
      category: { name: string };
    };
  } | null;
  bundle?: {
    id: string;
    name: string;
    slug: string;
    price: number;
    originalPrice: number;
    imageUrl: string;
    isAvailable: boolean;
    items?: Array<{
      quantity: number;
      unitLabel?: string;
      product?: { name: string };
    }>;
  } | null;
}

export function CartView({ items }: { items: CartItemData[] }) {
  const [activeNotesId, setActiveNotesId] = React.useState<string | null>(null);
  const [noteInputs, setNoteInputs] = React.useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = React.useState<string | null>(null);

  const handleQuantity = async (itemId: string, newQty: number, itemTitle: string, maxStock: number) => {
    setLoadingId(itemId);
    try {
      const res = await updateCartItemQuantityAction(itemId, newQty);
      if (res.adjusted) {
        notify.peringatan(`Stok ${itemTitle} tinggal ${maxStock}, jumlah disesuaikan.`);
      } else if (!res.success && res.message) {
        notify.galat(res.message);
      }
    } catch {
      notify.galat("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoadingId(null);
    }
  };

  const handleSaveNotes = async (itemId: string) => {
    const val = noteInputs[itemId] || "";
    try {
      await updateCartItemNotesAction(itemId, val);
      notify.sukses("Catatan pesanan disimpan.");
      setActiveNotesId(null);
    } catch {
      notify.galat("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    }
  };

  const handleRemove = async (itemId: string, itemTitle: string) => {
    setLoadingId(itemId);
    try {
      await removeCartItemAction(itemId);
      notify.sukses(`${itemTitle} dihapus.`);
    } catch {
      notify.galat("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoadingId(null);
    }
  };

  // Hitung total ringkasan di client
  const subtotal = items.reduce((acc, it) => {
    if (it.variant) {
      const base = it.variant.price;
      const promo = it.variant.product.isPromo ? it.variant.product.promoPercent : 0;
      const finalPrice = promo > 0 ? Math.round(base * (1 - promo / 100)) : base;
      return acc + finalPrice * it.quantity;
    }
    if (it.bundle) {
      return acc + it.bundle.price * it.quantity;
    }
    return acc;
  }, 0);

  if (items.length === 0) {
    return (
      <Card className="p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-primary-soft flex items-center justify-center text-primary mx-auto">
          <Trash2 className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-h2 text-fg">Keranjang Belanja Masih Kosong</h2>
          <p className="text-body text-muted mt-1">
            Pilih sayuran segar hasil panen petani hari ini dan masukkan ke keranjang.
          </p>
        </div>
        <div>
          <Link
            href="/produk"
            className="btn-interaktif inline-flex items-center justify-center h-11 px-5 rounded-[10px] bg-primary text-primary-fg text-body font-semibold hover:bg-primary/90 transition-colors"
          >
            Mulai Belanja
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Kolom Daftar Item Keranjang */}
        <div className="lg:col-span-2 space-y-3">
          {items.map((it) => {
            const isVariant = Boolean(it.variant);
            const isBundle = Boolean(it.bundle);
  const bundleIsi = isBundle
    ? formatIsiPaket(
        (it.bundle?.items || []).map((isi) => ({
          nama: isi.product?.name,
          satuan: isi.unitLabel,
          quantity: isi.quantity,
        }))
      )
    : "";
  const title = it.variant ? it.variant.product.name : it.bundle?.name || "Item";
            const imageUrl = it.variant ? it.variant.product.imageUrl : it.bundle?.imageUrl || "/images/placeholders/default.svg";
            const unitLabel = it.variant
              ? `${it.variant.unitWeight >= 1000 ? `${it.variant.unitWeight / 1000} kg` : `${it.variant.unitWeight} gr`} (${it.variant.unit})`
              : "Paket Hemat";
            const basePrice = it.variant ? it.variant.price : it.bundle?.price || 0;
            const promo = it.variant?.product.isPromo ? it.variant.product.promoPercent : 0;
            const unitPrice = promo > 0 ? Math.round(basePrice * (1 - promo / 100)) : basePrice;
            const itemTotal = unitPrice * it.quantity;
            const stock = it.variant ? it.variant.stock : 99;

            return (
              <Card key={it.id} className="p-3.5 space-y-3">
                <div className="flex gap-3">
                  <div className="relative w-20 h-20 rounded-[10px] overflow-hidden bg-surface-2 shrink-0">
                    <Image src={imageUrl} alt={title} fill className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-body font-bold text-fg truncate">
                        {title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleRemove(it.id, title)}
                        className="btn-interaktif text-muted hover:text-danger transition-colors p-1"
                        title="Hapus item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-caption text-muted mt-0.5">
                      {unitLabel}
                    </div>

                    {isBundle && bundleIsi && (
                      <div className="text-caption text-muted mt-0.5">
                        Isi: {bundleIsi}
                      </div>
                    )}

                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-body font-bold text-fg tabular-nums">
                        {formatRupiah(unitPrice)}
                      </span>
                      {promo > 0 && (
                        <span className="text-caption text-muted line-through tabular-nums">
                          {formatRupiah(basePrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Kontrol Kuantitas & Catatan */}
                <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveNotesId(activeNotesId === it.id ? null : it.id);
                        if (it.notes && noteInputs[it.id] === undefined) {
                          setNoteInputs((prev) => ({ ...prev, [it.id]: it.notes || "" }));
                        }
                      }}
                      className="text-caption font-medium text-primary hover:underline flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {it.notes ? "Ubah Catatan" : "Tambah Catatan"}
                    </button>
                    {it.notes && (
                      <span className="text-caption text-muted italic truncate max-w-[180px]">
                        &ldquo;{it.notes}&rdquo;
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-line rounded-[10px] overflow-hidden bg-bg">
                      <button
                        type="button"
                        disabled={loadingId === it.id}
                        onClick={() => handleQuantity(it.id, it.quantity - 1, title, stock)}
                        className="w-11 h-11 flex items-center justify-center hover:bg-surface-2 transition-colors disabled:opacity-50"
                      >
                        <Minus className="w-3.5 h-3.5 text-fg" />
                      </button>
                      <span className="w-10 text-center text-body font-semibold text-fg tabular-nums">
                        {it.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={loadingId === it.id || (isVariant && it.quantity >= stock)}
                        onClick={() => handleQuantity(it.id, it.quantity + 1, title, stock)}
                        className="w-11 h-11 flex items-center justify-center hover:bg-surface-2 transition-colors disabled:opacity-50"
                      >
                        <Plus className="w-3.5 h-3.5 text-fg" />
                      </button>
                    </div>

                    <span className="text-body font-bold text-fg min-w-[80px] text-right tabular-nums">
                      {formatRupiah(itemTotal)}
                    </span>
                  </div>
                </div>

                {/* Form Input Catatan Belanja (Maks 140 karakter) */}
                {activeNotesId === it.id && (
                  <div className="pt-2 border-t border-line space-y-2 anim-masuk">
                    <div className="flex items-center justify-between text-caption text-muted">
                      <span>Catatan untuk penjual:</span>
                      <span className="tabular-nums">
                        {(noteInputs[it.id] ?? it.notes ?? "").length}/140
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={140}
                      value={noteInputs[it.id] ?? it.notes ?? ""}
                      onChange={(e) =>
                        setNoteInputs((prev) => ({ ...prev, [it.id]: e.target.value }))
                      }
                      placeholder="Contoh: Pilih yang batangnya muda / jangan terlalu matang"
                      className="w-full h-10 px-3 bg-bg border border-line rounded-[10px] text-caption text-fg focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveNotesId(null)}
                        className="btn-interaktif px-3 py-1.5 text-caption text-muted hover:bg-surface-2 rounded-[10px]"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveNotes(it.id)}
                        className="btn-interaktif px-3 py-1.5 text-caption font-semibold bg-primary text-primary-fg rounded-[10px] hover:bg-primary/90"
                      >
                        Simpan Catatan
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {/* Kolom Ringkasan Belanja */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="p-4 space-y-4">
            <h2 className="text-h3 text-fg border-b border-line pb-3">
              Ringkasan Belanja
            </h2>

            <div className="space-y-2 text-body">
              <div className="flex justify-between text-muted">
                <span>Subtotal ({items.length} item)</span>
                <span className="font-semibold text-fg tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Ongkos Kirim</span>
                <span className="text-caption text-muted">
                  Dihitung di checkout
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex justify-between items-baseline">
              <span className="text-body font-semibold text-fg">
                Total Estimasi:
              </span>
              <span className="text-h2 text-primary font-bold tabular-nums">
                {formatRupiah(subtotal)}
              </span>
            </div>

            <Link
              href="/checkout"
              className="btn-interaktif w-full h-12 rounded-[10px] bg-primary text-primary-fg hover:bg-primary/90 transition-colors text-body font-semibold flex items-center justify-center gap-2"
            >
              Lanjut ke Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
