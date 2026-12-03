"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { formatRupiah } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  MapPin,
  Clock,
  Tag,
  Plus,
  Trash2,
  AlertCircle,
  ShieldCheck,
  Edit2,
} from "lucide-react";
import { deleteAddressAction, setDefaultAddressAction } from "@/app/actions/address";
import { validateVoucherAction } from "@/app/actions/voucher";
import { createOrderAction } from "@/app/actions/order";
import { notify } from "@/lib/notify";
import { KalenderKirim } from "./KalenderKirim";
import type { DeliverySlot } from "@/lib/schemas";
import type { DayAvailability } from "@/lib/kalender";
import { AlamatFormModal } from "./AlamatFormModal";

interface AddressItem {
  id: string;
  recipient: string;
  phoneNumber: string;
  street: string;
  subdistrict: string | null;
  district: string | null;
  city: string | null;
  postalCode: string | null;
  benchmark: string | null;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
}

interface CartItemSummary {
  id: string;
  name: string;
  unitLabel: string;
  price: number;
  quantity: number;
  isi?: string;
}

interface VoucherData {
  id: string;
  code: string;
  name: string;
  discountType: string;
  discountValue: number;
  maxDiscount: number | null;
  minSpend: number;
}

interface StoreInfo {
  minSpend: number;
  freeShippingMin: number;
  tokoSiap: boolean;
  isAdmin?: boolean;
}

interface CheckoutViewProps {
  addresses: AddressItem[];
  cartItems: CartItemSummary[];
  calendarDays: DayAvailability[];
  defaultDateStr: string;
  defaultSlotId: string;
  storeInfo: StoreInfo;
}

export function CheckoutView({
  addresses,
  cartItems,
  calendarDays,
  defaultDateStr,
  defaultSlotId,
  storeInfo,
}: CheckoutViewProps) {
  const router = useRouter();
  const [submittingOrder, setSubmittingOrder] = React.useState(false);

  // 1. Alamat
  const initialAddress = addresses.find((a) => a.isDefault) || addresses[0];
  const [selectedAddressId, setSelectedAddressId] = React.useState<string>(
    initialAddress?.id || ""
  );
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editAddress, setEditAddress] = React.useState<AddressItem | null>(null);
  const [addrList, setAddrList] = React.useState<AddressItem[]>(addresses);

  // 2. Kalender & Slot
  const [selectedDateStr, setSelectedDateStr] = React.useState(defaultDateStr);
  const [selectedSlot, setSelectedSlot] = React.useState<DeliverySlot>(
    defaultSlotId as DeliverySlot
  );

  // 3. Voucher
  const [voucherCode, setVoucherCode] = React.useState("");
  const [appliedVoucher, setAppliedVoucher] = React.useState<VoucherData | null>(null);

  // 4. Ongkir dari API
  const currentAddress = addrList.find((a) => a.id === selectedAddressId);
  const [ongkirInfo, setOngkirInfo] = React.useState<{
    km: number;
    ongkir: number;
    dalamJangkauan: boolean;
    maxDistanceKm: number;
  } | null>(null);
  const [isLoadingOngkir, setIsLoadingOngkir] = React.useState(false);

  // Hitung ongkir saat alamat berubah
  React.useEffect(() => {
    const timer = setTimeout(async () => {
      const addr = addrList.find((a) => a.id === selectedAddressId);
      if (!addr || addr.latitude === null || addr.longitude === null || !storeInfo.tokoSiap) {
        setOngkirInfo(null);
        return;
      }

      setIsLoadingOngkir(true);
      try {
        const res = await fetch("/api/lokasi/ongkir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat: addr.latitude, lng: addr.longitude }),
        });
        if (res.ok) {
          const json = await res.json();
          setOngkirInfo({
            km: json.km,
            ongkir: json.ongkir,
            dalamJangkauan: json.dalamJangkauan,
            maxDistanceKm: json.maxDistanceKm,
          });
        } else {
          setOngkirInfo(null);
        }
      } catch {
        setOngkirInfo(null);
      } finally {
        setIsLoadingOngkir(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [selectedAddressId, addrList, storeInfo.tokoSiap]);

  // Hitung subtotal dan ongkir untuk tampilan
  const subtotal = cartItems.reduce((acc, it) => acc + it.price * it.quantity, 0);
  const ongkirRaw = ongkirInfo?.ongkir ?? 0;
  const isFreeShipping = subtotal >= storeInfo.freeShippingMin;
  const shippingFee = isFreeShipping ? 0 : ongkirRaw;
  const freeShippingShortfall = Math.max(0, storeInfo.freeShippingMin - subtotal);

  let discount = 0;
  if (appliedVoucher && subtotal >= appliedVoucher.minSpend) {
    if (appliedVoucher.discountType === "PERCENT") {
      const calc = Math.round((subtotal * appliedVoucher.discountValue) / 100);
      discount = appliedVoucher.maxDiscount !== null
        ? Math.min(calc, appliedVoucher.maxDiscount)
        : calc;
    } else {
      discount = Math.min(subtotal, appliedVoucher.discountValue);
    }
  }
  const total = Math.max(0, subtotal - discount + shippingFee);
  const isEligibleForOrder = subtotal >= storeInfo.minSpend;
  const minSpendShortfall = Math.max(0, storeInfo.minSpend - subtotal);

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) return;
    try {
      const res = await validateVoucherAction(voucherCode, subtotal);
      if (!res.success) {
        setAppliedVoucher(null);
        notify.galat(res.message || "Voucher tidak valid.");
      } else if (res.voucher) {
        setAppliedVoucher(res.voucher);
        notify.sukses(res.message || `Voucher ${res.voucher.name} berhasil diterapkan.`);
      }
    } catch {
      notify.galat("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    try {
      const res = await deleteAddressAction(addressId);
      if (res.success) {
        notify.sukses("Alamat berhasil dihapus.");
        setAddrList((prev) => prev.filter((a) => a.id !== addressId));
        if (selectedAddressId === addressId) {
          const remaining = addrList.filter((a) => a.id !== addressId);
          setSelectedAddressId(remaining[0]?.id || "");
        }
      } else {
        notify.galat(res.message || "Gagal menghapus alamat.");
      }
    } catch {
      notify.galat("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    }
  };

  const handleSetDefaultAddress = async (addressId: string) => {
    try {
      const res = await setDefaultAddressAction(addressId);
      if (res.success) {
        notify.sukses("Alamat utama berhasil diperbarui.");
      } else {
        notify.galat(res.message || "Gagal mengubah alamat utama.");
      }
    } catch {
      notify.galat("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    }
  };

  const handleKalenderSelect = (dateStr: string, slotId: DeliverySlot) => {
    setSelectedDateStr(dateStr);
    setSelectedSlot(slotId);
  };

  const canOrder =
    isEligibleForOrder &&
    !!selectedAddressId &&
    currentAddress?.latitude !== null &&
    currentAddress?.latitude !== undefined &&
    storeInfo.tokoSiap &&
    ongkirInfo?.dalamJangkauan !== false;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {/* Kolom Kiri: Alamat, Slot Kirim */}
      <div className="lg:col-span-2 space-y-6">
        {/* Bagian 1: Alamat Pengiriman */}
        <Card className="p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-h3 text-fg flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Alamat Pengiriman
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => { setEditAddress(null); setModalOpen(true); }}
              className="btn-interaktif flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Tambah Alamat
            </Button>
          </div>

          {addrList.length === 0 ? (
            <p className="text-body text-muted">
              Belum ada alamat pengiriman. Silakan tambah alamat terlebih dahulu.
            </p>
          ) : (
            <div className="space-y-2.5">
              {addrList.map((addr) => {
                const isSelected = selectedAddressId === addr.id;
                const hasCoord = addr.latitude !== null && addr.longitude !== null;
                return (
                  <div
                    key={addr.id}
                    onClick={() => hasCoord && setSelectedAddressId(addr.id)}
                    className={`p-3.5 rounded-xl border transition-all ${
                      hasCoord ? "cursor-pointer" : "cursor-not-allowed opacity-70"
                    } ${
                      isSelected
                        ? "border-primary bg-primary-soft ring-1 ring-primary"
                        : "border-line bg-surface hover:bg-surface-2"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-fg text-body">
                            {addr.recipient}
                          </span>
                          <span className="text-caption text-muted">
                            ({addr.phoneNumber})
                          </span>
                          {addr.isDefault && (
                            <span className="text-[11px] font-semibold bg-primary-soft text-primary px-1.5 py-0.5 rounded-full">
                              Utama
                            </span>
                          )}
                          {!hasCoord && (
                            <span className="text-[11px] font-semibold bg-warning-soft text-warning px-1.5 py-0.5 rounded-full">
                              Titik lokasi belum ditentukan
                            </span>
                          )}
                        </div>
                        <p className="text-caption text-fg">
                          {addr.street}
                          {addr.district ? `, ${addr.district}` : ""}
                          {addr.city ? `, ${addr.city}` : ""}
                          {addr.postalCode ? ` ${addr.postalCode}` : ""}
                        </p>
                        {isSelected && ongkirInfo && (
                          <span className="text-[11px] text-primary font-medium block">
                            Jarak ± {ongkirInfo.km} km · Ongkir {formatRupiah(ongkirInfo.ongkir)}
                          </span>
                        )}
                        {isSelected && isLoadingOngkir && (
                          <span className="text-[11px] text-muted block animate-pulse">
                            Menghitung ongkir...
                          </span>
                        )}
                        {isSelected && !storeInfo.tokoSiap && (
                          <span className="text-[11px] text-warning block">
                            Ongkir belum bisa dihitung. Hubungi admin.
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditAddress(addr);
                            setModalOpen(true);
                          }}
                          className="btn-interaktif text-muted hover:text-primary p-1"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetDefaultAddress(addr.id);
                            }}
                            className="text-caption text-primary hover:underline"
                          >
                            Set Utama
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteAddress(addr.id);
                          }}
                          className="btn-interaktif text-muted hover:text-danger p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Tombol tentukan titik jika belum ada koordinat */}
                    {!hasCoord && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditAddress(addr);
                          setModalOpen(true);
                        }}
                        className="mt-2 text-caption text-primary hover:underline flex items-center gap-1"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Tentukan titik
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Peringatan di luar jangkauan */}
          {selectedAddressId && ongkirInfo && !ongkirInfo.dalamJangkauan && (
            <div className="p-3 bg-danger-soft border border-danger/20 rounded-[10px] text-caption text-danger flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Titik ini di luar jangkauan pengiriman (maks {ongkirInfo.maxDistanceKm} km).
                Pilih alamat lain atau geser titik ke lokasi yang lebih dekat.
              </span>
            </div>
          )}
        </Card>

        {/* Bagian 2: Kalender Pengiriman */}
        <Card className="p-4 space-y-4">
          <h2 className="text-h3 text-fg flex items-center gap-2 border-b border-line pb-3">
            <Clock className="w-5 h-5 text-primary" />
            Jadwal &amp; Waktu Pengiriman
          </h2>
          <KalenderKirim
            days={calendarDays}
            selectedDateStr={selectedDateStr}
            selectedSlotId={selectedSlot}
            onSelect={handleKalenderSelect}
          />
        </Card>
      </div>

      {/* Kolom Kanan: Rincian Produk & Ringkasan */}
      <div className="lg:col-span-1 space-y-4">
        <Card className="p-4 space-y-4">
          <h2 className="text-h3 text-fg border-b border-line pb-3">
            Ringkasan Pesanan
          </h2>

          {/* Rincian Item Ringkas */}
          <div className="space-y-2 max-h-48 overflow-y-auto divide-y divide-line pr-1">
            {cartItems.map((item) => (
              <div key={item.id} className="pt-2 first:pt-0 flex justify-between text-caption">
                <div>
                  <span className="font-semibold text-fg block">{item.name}</span>
                  <span className="text-muted">
                    {item.quantity}x {item.unitLabel}
                  </span>
                  {item.isi && (
                    <span className="text-muted block">Isi: {item.isi}</span>
                  )}
                </div>
                <span className="font-bold text-fg tabular-nums">
                  {formatRupiah(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Voucher */}
          <div className="pt-3 border-t border-line space-y-2">
            <label className="block text-caption font-semibold text-fg flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-promo-text" />
              Kode Voucher
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Contoh: PANEN10"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                className="flex-1 h-9 px-3 bg-bg border border-line rounded-[10px] text-caption text-fg focus:outline-none focus:ring-1 focus:ring-primary uppercase"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleApplyVoucher}
                className="btn-interaktif"
              >
                Gunakan
              </Button>
            </div>
          </div>

          {/* Perhitungan Angka */}
          <div className="pt-3 border-t border-line space-y-2 text-body">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span className="font-semibold text-fg tabular-nums">
                {formatRupiah(subtotal)}
              </span>
            </div>

            {discount > 0 && (
              <div className="flex justify-between text-promo-text font-medium">
                <span>Diskon Voucher</span>
                <span className="tabular-nums">- {formatRupiah(discount)}</span>
              </div>
            )}

            <div className="flex justify-between text-muted">
              <div>
                <span>Ongkos Kirim</span>
                {ongkirInfo && (
                  <span className="text-[11px] text-muted block">
                    (± {ongkirInfo.km} km)
                  </span>
                )}
              </div>
              <div className="text-right">
                {!storeInfo.tokoSiap ? (
                  <span className="text-[11px] text-warning">Belum bisa dihitung</span>
                ) : isFreeShipping ? (
                  <span className="font-semibold text-primary">GRATIS</span>
                ) : isLoadingOngkir ? (
                  <span className="text-muted animate-pulse">Menghitung...</span>
                ) : ongkirInfo ? (
                  <span className="font-semibold text-fg tabular-nums">
                    {formatRupiah(shippingFee)}
                  </span>
                ) : (
                  <span className="text-muted text-[11px]">Pilih alamat</span>
                )}
              </div>
            </div>

            {!isFreeShipping && freeShippingShortfall > 0 && ongkirInfo && (
              <p className="text-[11px] text-muted bg-bg p-2 rounded-[10px]">
                Tambah <strong className="text-fg tabular-nums">{formatRupiah(freeShippingShortfall)}</strong> lagi untuk gratis ongkir.
              </p>
            )}

            <div className="pt-2 border-t border-line flex justify-between items-baseline">
              <span className="text-body font-bold text-fg">Total Pembayaran:</span>
              <span className="text-h2 font-bold text-primary tabular-nums">
                {formatRupiah(total)}
              </span>
            </div>
          </div>

          {/* Validasi & Tombol Order */}
          {!isEligibleForOrder ? (
            <div className="p-3 bg-warning-soft border border-warning/20 rounded-[10px] text-caption text-warning flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <span>
                Minimal belanja <strong className="tabular-nums">{formatRupiah(storeInfo.minSpend)}</strong>.
                Kurang <span className="tabular-nums">{formatRupiah(minSpendShortfall)}</span>.
              </span>
            </div>
          ) : !storeInfo.tokoSiap ? (
            <div className="p-3 bg-warning-soft border border-warning/20 rounded-[10px] text-caption text-warning flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <span>Ongkir belum bisa dihitung. Hubungi admin.</span>
              {storeInfo.isAdmin && (
                <a href="/admin/pengiriman" className="underline">Atur titik toko</a>
              )}
            </div>
          ) : (
            <Button
              type="button"
              variant="primary"
              disabled={submittingOrder || !canOrder}
              className="btn-interaktif w-full h-12 text-body font-semibold flex items-center justify-center gap-2"
              onClick={async () => {
                if (!selectedAddressId) {
                  notify.galat("Pilih alamat pengiriman terlebih dahulu.");
                  return;
                }
                if (!ongkirInfo?.dalamJangkauan) {
                  notify.galat("Alamat di luar jangkauan pengiriman.");
                  return;
                }
                setSubmittingOrder(true);
                try {
                  const res = await createOrderAction({
                    addressId: selectedAddressId,
                    deliverySlotId: selectedSlot,
                    deliveryDate: selectedDateStr,
                    voucherCode: appliedVoucher?.code,
                  });
                  if (res.success && res.orderId) {
                    notify.sukses("Pesanan berhasil dibuat.");
                    router.push(`/pesanan/${res.orderId}`);
                  } else {
                    notify.galat(res.message || "Gagal membuat pesanan.");
                  }
                } catch {
                  notify.galat("Gagal memproses pesanan. Periksa koneksi lalu coba lagi.");
                } finally {
                  setSubmittingOrder(false);
                }
              }}
            >
              <ShieldCheck className="w-5 h-5" />
              {submittingOrder ? "Memproses Pesanan..." : "Buat Pesanan"}
            </Button>
          )}
        </Card>
      </div>

      {/* Modal Form Alamat */}
      <AlamatFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={async () => {
          setModalOpen(false);
          // Muat ulang daftar alamat
          try {
            const { refreshAddressList } = await import("@/app/actions/address");
            if (typeof refreshAddressList === "function") {
              const newList = await refreshAddressList();
              if (newList) setAddrList(newList as AddressItem[]);
            }
          } catch {
            // Jika tidak ada fungsi, reload halaman
            router.refresh();
          }
        }}
        initialData={editAddress}
      />
    </div>
  );
}
