"use client";

import * as React from "react";
import Image from "next/image";
import { formatRupiah, formatIsiPaket } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { notify } from "@/lib/notify";
import { tandaiSudahBayarAction, batalkanOlehPelangganAction } from "@/app/actions/order";
import {
  Copy,
  Clock,
  CheckCircle2,
  ExternalLink,
  QrCode,
  Download,
  AlertTriangle,
  X,
} from "lucide-react";

interface OrderDetailClientProps {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    batalOtomatis?: boolean;
    total: number;
    subtotal: number;
    discountAmount: number;
    shippingFee: number;
    recipientName: string;
    phoneNumber: string;
    streetAddress: string;
    district: string | null;
    city: string | null;
    postalCode: string | null;
    deliverySlotTime: string;
    expiresAt: string;
    paymentMarkedAt: string | null;
    distanceKm?: number | null;
    deliveryDate?: string | null;
    items: {
      id: string;
      productName: string;
      unitName: string;
      price: number;
      quantity: number;
      notes: string | null;
      bundleItemsSnapshot?: string | null;
    }[];
    statusHistory: {
      id: string;
      status: string;
      notes: string | null;
      createdAt: string;
    }[];
  };
  waLink: string;
  namaQris: string;
  hasQrisImage: boolean;
  waAdminLink?: string;
}

export function OrderDetailClient({
  order,
  waLink,
  namaQris,
  hasQrisImage,
  waAdminLink,
}: OrderDetailClientProps) {
  const [marked, setMarked] = React.useState(Boolean(order.paymentMarkedAt));
  const [currentStatus, setCurrentStatus] = React.useState(order.status);
  const isMenungguBayar = currentStatus === "MENUNGGU_PEMBAYARAN";

  // State Dialog Pembatalan
  const [showCancelDialog, setShowCancelDialog] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");
  const [isCancelling, setIsCancelling] = React.useState(false);

  // Countdown timer jika masih menunggu bayar dan belum ditandai
  const [timeLeft, setTimeLeft] = React.useState<string>("");
  const [isExpired, setIsExpired] = React.useState(false);

  React.useEffect(() => {
    if (!isMenungguBayar || marked) return;

    function updateTimer() {
      const diff = new Date(order.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft("00:00:00");
        setIsExpired(true);
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(
          `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
        );
      }
    }

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [order.expiresAt, isMenungguBayar, marked]);

  const copyNominal = () => {
    navigator.clipboard.writeText(String(order.total));
    notify.sukses("Nominal disalin");
  };

  const handleKirimBuktiClick = () => {
    tandaiSudahBayarAction(order.id).then((res) => {
      if (res.success) {
        setMarked(true);
      }
    });
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCancelling(true);
    try {
      const res = await batalkanOlehPelangganAction(order.id, cancelReason);
      if (res.success) {
        notify.sukses("Pesanan berhasil dibatalkan.");
        setCurrentStatus("DIBATALKAN");
        setShowCancelDialog(false);
      } else {
        notify.peringatan(res.message || "Status pesanan sudah berubah. Muat ulang halaman.");
        setShowCancelDialog(false);
      }
    } catch {
      notify.galat("Gagal membatalkan pesanan. Periksa koneksi.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── BANNER PEMBATALAN OTOMATIS (B5.g) ── */}
      {currentStatus === "DIBATALKAN" && order.batalOtomatis && (
        <Card className="p-5 border-danger/30 bg-danger-soft/20 space-y-3 anim-masuk">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-body font-bold text-danger">Pesanan Dibatalkan Otomatis</h3>
              <p className="text-caption text-fg">
                Pesanan dibatalkan karena melewati batas waktu bayar. Sudah transfer? Hubungi admin lewat WhatsApp.
              </p>
            </div>
          </div>
          {waAdminLink && (
            <div className="pt-1">
              <a
                href={waAdminLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-interaktif inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-fg text-caption font-semibold"
              >
                <span>Hubungi Admin via WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </Card>
      )}

      {/* ── BAGIAN PEMBAYARAN QRIS (Hanya jika MENUNGGU_PEMBAYARAN) ── */}
      {isMenungguBayar && (
        <Card className="p-6 space-y-6 border-line">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-4">
            <div>
              <h2 className="text-h2 text-fg">Pembayaran QRIS</h2>
              <p className="text-caption text-muted">
                Transfer persis nominal berikut menggunakan aplikasi e-wallet atau mobile banking
              </p>
            </div>
            {!marked && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning-soft text-warning text-caption font-semibold self-start sm:self-auto">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Batas Waktu:</span>
                <span className="tabular-nums font-mono">{timeLeft || "..."}</span>
              </div>
            )}
          </div>

          {/* Banner Status Ditandai Bayar */}
          {marked && (
            <div className="p-4 rounded-xl bg-primary-soft text-primary border border-primary/20 space-y-2 anim-masuk">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-body font-semibold">
                    Bukti sudah ditandai terkirim. Admin akan memeriksa pembayaranmu.
                  </p>
                  <p className="text-caption text-muted">
                    Pesananmu tidak akan dibatalkan otomatis saat batas waktu habis.
                  </p>
                </div>
              </div>
              <div className="pt-2">
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-caption font-semibold text-primary underline"
                >
                  <span>Buka WhatsApp lagi</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}

          {/* Nominal Persis & Tombol Salin */}
          <div className="p-4 bg-bg rounded-xl border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-caption text-muted block">Total Nominal Transfer:</span>
              <span className="text-h1 font-bold text-fg tabular-nums">
                {formatRupiah(order.total)}
              </span>
              <span className="text-[11px] text-muted block mt-0.5">
                Nominal diketik sendiri di aplikasi pembayaran sesuai angka di atas.
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copyNominal}
              className="btn-interaktif self-start sm:self-auto flex items-center gap-1.5"
            >
              <Copy className="w-4 h-4" />
              Salin Nominal
            </Button>
          </div>

          {/* Tampilan Gambar QRIS */}
          <div className="flex flex-col items-center justify-center p-6 bg-surface rounded-xl border border-line space-y-4">
            {hasQrisImage ? (
              <div className="relative w-72 h-72 sm:w-80 sm:h-80 border border-line rounded-xl overflow-hidden bg-paper p-3 shadow-xs">
                <Image
                  src="/qris.png"
                  alt={`Kode QRIS Pembayaran Pesanan ${order.orderNumber}`}
                  fill
                  className="object-contain"
                  priority
                />
              </div>
            ) : (
              <div className="w-72 h-72 sm:w-80 sm:h-80 border border-line rounded-xl flex flex-col items-center justify-center text-center p-4 bg-surface-2 space-y-2">
                <QrCode className="w-12 h-12 text-muted" />
                <span className="text-caption text-muted font-medium">
                  QRIS belum dipasang oleh pemilik toko
                </span>
              </div>
            )}

            {hasQrisImage && (
              <a
                href="/qris.png"
                download={`QRIS-${order.orderNumber}.png`}
                className="btn-interaktif inline-flex items-center gap-1.5 px-4 py-2 text-caption font-semibold rounded-lg border border-line bg-surface hover:bg-surface-2 text-fg transition-colors"
              >
                <Download className="w-4 h-4" />
                Simpan gambar QRIS
              </a>
            )}

            <p className="text-caption text-muted text-center max-w-sm">
              Penerima: <strong className="text-fg">{namaQris}</strong>. Pastikan nama ini muncul sebelum membayar.
            </p>
          </div>

          {/* 3 Langkah Pembayaran */}
          <div className="space-y-3">
            <h3 className="text-body font-semibold text-fg">3 Langkah Pembayaran Mudah:</h3>
            <ol className="space-y-2 text-body text-fg list-decimal list-inside">
              <li>
                <span className="font-medium">Bayar:</span> Pindai QR di atas atau buka gambar QR di aplikasi perbankan/e-wallet Anda. Masukkan nominal persis{" "}
                <strong className="tabular-nums">{formatRupiah(order.total)}</strong>.
              </li>
              <li>
                <span className="font-medium">Kirim Bukti:</span> Klik tombol hijau di bawah untuk membuka obrolan WhatsApp resmi dengan pesan yang sudah terisi otomatis.
              </li>
              <li>
                <span className="font-medium">Tunggu Konfirmasi:</span> Admin akan mencocokkan mutasi dan mengubah status pesanan Anda.
              </li>
            </ol>
          </div>

          {/* Tombol Utama Kirim Bukti ke WhatsApp & Batalkan Pesanan */}
          {!isExpired ? (
            <div className="space-y-3 pt-2">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleKirimBuktiClick}
                className="btn-interaktif w-full h-12 rounded-[10px] bg-primary text-primary-fg hover:bg-primary/90 flex items-center justify-center gap-2 font-semibold text-body shadow-sm"
              >
                <span>Kirim bukti ke WhatsApp</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              {/* Tombol Batalkan Pesanan Sesuai Syarat Keputusan Pemilik */}
              {!marked ? (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowCancelDialog(true)}
                    className="text-caption text-danger hover:underline font-medium p-1"
                  >
                    Batalkan pesanan
                  </button>
                </div>
              ) : (
                <div className="text-center text-caption text-muted">
                  Pesanan sudah ditandai bayar. Jika ingin membatalkan,{" "}
                  <a
                    href={waAdminLink || waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline font-medium inline-flex items-center gap-0.5"
                  >
                    <span>hubungi admin</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>.
                </div>
              )}

              <p className="text-[11px] text-muted text-center">
                Lampirkan foto bukti transfer di chat WhatsApp.
              </p>
            </div>
          ) : (
            <div className="p-3 bg-danger-soft border border-danger/20 rounded-[10px] text-caption text-danger flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Waktu pembayaran telah habis. Pesanan ini dibatalkan secara otomatis jika belum ditandai.</span>
            </div>
          )}
        </Card>
      )}

      {/* Dialog Konfirmasi Pembatalan Pelanggan */}
      {showCancelDialog && (
        <div className="fixed inset-0 z-50 bg-scrim/60 flex items-center justify-center p-4 anim-masuk">
          <div className="bg-surface rounded-2xl border border-line w-full max-w-md p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-h3 text-fg">Batalkan Pesanan</h3>
              <button
                type="button"
                onClick={() => setShowCancelDialog(false)}
                className="text-muted hover:text-fg p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-warning-soft text-warning rounded-xl text-caption">
              Jika kamu sudah transfer, jangan batalkan di sini. Kirim bukti ke WhatsApp admin.
            </div>

            <form onSubmit={handleConfirmCancel} className="space-y-4">
              <div>
                <label className="text-caption text-muted block mb-1">
                  Alasan pembatalan (opsional, maks 200 karakter)
                </label>
                <textarea
                  maxLength={200}
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Contoh: Ingin mengubah alamat atau jadwal pengiriman"
                  className="w-full p-2.5 bg-bg border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCancelDialog(false)}
                  disabled={isCancelling}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isCancelling}
                  className="bg-danger hover:bg-danger/90 text-primary-fg"
                >
                  {isCancelling ? "Membatalkan..." : "Ya, Batalkan Pesanan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── RINCIAN PESANAN LENGKAP ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          {/* Daftar Item */}
          <Card className="p-4 space-y-4">
            <h3 className="text-h3 text-fg border-b border-line pb-3">
              Item Pesanan ({order.items.length})
            </h3>
            <div className="divide-y divide-line">
              {order.items.map((it) => {
                let isiPaket: { nama?: string; satuan?: string; perPaket?: number }[] = [];
                if (it.bundleItemsSnapshot) {
                  try {
                    isiPaket = JSON.parse(it.bundleItemsSnapshot);
                  } catch {
                    isiPaket = [];
                  }
                }

                return (
                <div key={it.id} className="py-3 first:pt-0 last:pb-0 flex justify-between gap-3 text-body">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-fg block">{it.productName}</span>
                    <span className="text-caption text-muted block">
                      {it.quantity} x {formatRupiah(it.price)} / {it.unitName}
                    </span>
                    {isiPaket.length > 0 && (
                      <span className="text-caption text-muted block">
                        Isi: {formatIsiPaket(isiPaket)}
                      </span>
                    )}
                    {it.notes && (
                      <span className="text-[11px] text-muted italic block">
                        Catatan: &ldquo;{it.notes}&rdquo;
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-fg tabular-nums self-center">
                    {formatRupiah(it.price * it.quantity)}
                  </span>
                </div>
                );
              })}
            </div>
          </Card>

          {/* Garis Waktu Riwayat Status */}
          <Card className="p-4 space-y-4">
            <h3 className="text-h3 text-fg border-b border-line pb-3">
              Riwayat Status Pesanan
            </h3>
            <div className="space-y-3">
              {order.statusHistory.map((hist, idx) => (
                <div key={hist.id} className="flex gap-3 text-caption">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-primary mt-1" />
                    {idx < order.statusHistory.length - 1 && (
                      <div className="w-0.5 flex-1 bg-line my-1" />
                    )}
                  </div>
                  <div className="space-y-0.5 pb-2">
                    <span className="font-semibold text-fg block">
                      {hist.status.replace("_", " ")}
                    </span>
                    {hist.notes && (
                      <p className="text-muted">{hist.notes}</p>
                    )}
                    <span className="text-[11px] text-muted block">
                      {new Date(hist.createdAt).toLocaleString("id-ID", {
                        timeZone: "Asia/Jakarta",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })} WIB
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Kolom Kanan: Alamat, Pengiriman & Rincian Biaya */}
        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <h3 className="text-h3 text-fg border-b border-line pb-2">
              Alamat Pengiriman
            </h3>
            <div className="text-caption text-fg space-y-1">
              <span className="font-bold text-body block">{order.recipientName}</span>
              <span className="text-muted block">{order.phoneNumber}</span>
              <p>{order.streetAddress}</p>
              <p>
                {order.district ? `${order.district}, ` : ""}
                {order.city} {order.postalCode}
              </p>
              {order.distanceKm !== null && order.distanceKm !== undefined && (
                <p className="text-muted">Jarak: ± {order.distanceKm} km</p>
              )}
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <h3 className="text-h3 text-fg border-b border-line pb-2">
              Jadwal Pengiriman
            </h3>
            <p className="text-body font-semibold text-fg">
              {order.deliveryDate
                ? `Dikirim ${new Date(order.deliveryDate).toLocaleDateString("id-ID", {
                    timeZone: "Asia/Jakarta",
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })} · Slot ${order.deliverySlotTime}`
                : `Slot ${order.deliverySlotTime}`}
            </p>
          </Card>

          <Card className="p-4 space-y-3">
            <h3 className="text-h3 text-fg border-b border-line pb-2">
              Ringkasan Pembayaran
            </h3>
            <div className="space-y-2 text-caption">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="tabular-nums text-fg">{formatRupiah(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-promo-text">
                  <span>Diskon Voucher</span>
                  <span className="tabular-nums">- {formatRupiah(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>
                  Ongkos Kirim {order.distanceKm ? `(± ${order.distanceKm} km)` : ""}
                </span>
                <span className="tabular-nums text-fg">
                  {order.shippingFee === 0 ? "GRATIS" : formatRupiah(order.shippingFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-line flex justify-between text-body font-bold text-fg">
                <span>Total</span>
                <span className="text-primary tabular-nums">{formatRupiah(order.total)}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
