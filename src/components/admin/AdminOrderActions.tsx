"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
  updateOrderStatusAdminAction,
  pulihkanDanTerimaPesananAdminAction,
} from "@/app/actions/order";
import { formatRupiah } from "@/lib/format";
import {
  buatLinkWaNotifTerima,
  buatLinkWaMintaBuktiUlang,
} from "@/lib/order";
import { notify } from "@/lib/notify";
import {
  Check,
  X,
  Package,
  Truck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  MessageSquare,
} from "lucide-react";

const emptySubscribe = () => () => {};
function useMounted() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export interface AdminTerimaDialogProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  orderNumber: string;
  recipientName: string;
  total: number;
  paymentMarkedAt?: Date | string | null;
  phoneNumber?: string;
  deliveryDate?: Date | string | null;
  deliverySlotTime?: string;
}

export function AdminTerimaDialog({
  isOpen,
  onClose,
  orderId,
  orderNumber,
  recipientName,
  total,
  paymentMarkedAt,
  phoneNumber,
  deliveryDate,
  deliverySlotTime,
}: AdminTerimaDialogProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [sudahCocok, setSudahCocok] = React.useState(false);
  const mounted = useMounted();

  const handleClose = () => {
    setSudahCocok(false);
    onClose();
  };

  if (!isOpen || !mounted) return null;

  const waktuDitandaiStr = paymentMarkedAt
    ? new Date(paymentMarkedAt).toLocaleString("id-ID", {
        timeZone: "Asia/Jakarta",
        dateStyle: "medium",
        timeStyle: "short",
      }) + " WIB"
    : "Belum ditandai pembeli";

  const handleTerima = async () => {
    if (!sudahCocok) return;
    setLoading(true);
    try {
      const res = await updateOrderStatusAdminAction({
        orderId,
        dariStatus: "MENUNGGU_PEMBAYARAN",
        keStatus: "DIPROSES",
        catatan: "Pembayaran QRIS dikonfirmasi oleh admin",
      });

      if (res.success) {
        handleClose();
        if (phoneNumber) {
          const waLink = buatLinkWaNotifTerima({
            telepon: phoneNumber,
            nama: recipientName,
            nomorPesanan: orderNumber,
            total,
            deliveryDate,
            deliverySlotTime: deliverySlotTime || "",
          });
          notify.sukses("Pembayaran berhasil diterima. Status pesanan diubah ke DIPROSES.", {
            action: {
              label: "Beri tahu pelanggan",
              onClick: () => window.open(waLink, "_blank"),
            },
            duration: 8000,
          });
        } else {
          notify.sukses("Pembayaran berhasil diterima. Status pesanan diubah ke DIPROSES.");
        }
        router.refresh();
      } else {
        notify.peringatan(res.message || "Status pesanan sudah berubah. Muat ulang halaman.");
      }
    } catch {
      notify.galat("Gagal memproses konfirmasi pembayaran. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl space-y-4">
        <h3 className="text-h3 text-fg">Konfirmasi Terima Pembayaran</h3>

        <div className="rounded-xl border border-line bg-surface-2 p-3.5 space-y-2 text-caption">
          <div className="flex justify-between items-center">
            <span className="text-muted">Nomor Pesanan:</span>
            <span className="font-bold text-fg">{orderNumber}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted">Pelanggan:</span>
            <span className="font-semibold text-fg">{recipientName}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted">Nominal Pembayaran:</span>
            <span className="font-bold text-primary tabular-nums">{formatRupiah(total)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted">Waktu Ditandai:</span>
            <span className="text-fg">{waktuDitandaiStr}</span>
          </div>
        </div>

        <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={sudahCocok}
            onChange={(e) => setSudahCocok(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-line text-primary focus:ring-primary"
          />
          <span className="text-caption font-medium text-fg">
            Sudah saya cocokkan dengan mutasi rekening atau e-wallet.
          </span>
        </label>

        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={loading}
            onClick={handleClose}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={loading || !sudahCocok}
            onClick={handleTerima}
          >
            {loading ? "Menyimpan..." : "Terima"}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function AdminTerimaButton(props: {
  orderId: string;
  orderNumber: string;
  recipientName: string;
  total: number;
  paymentMarkedAt?: Date | string | null;
  phoneNumber?: string;
  deliveryDate?: Date | string | null;
  deliverySlotTime?: string;
}) {
  const [show, setShow] = React.useState(false);
  return (
    <>
      <Button
        type="button"
        variant="primary"
        size="sm"
        onClick={() => setShow(true)}
        className="btn-interaktif inline-flex items-center gap-1 text-caption font-semibold"
      >
        <Check className="w-3.5 h-3.5" />
        Terima
      </Button>
      <AdminTerimaDialog
        isOpen={show}
        onClose={() => setShow(false)}
        {...props}
      />
    </>
  );
}

export interface AdminOrderActionsProps {
  orderId: string;
  orderNumber: string;
  currentStatus: string;
  total: number;
  recipientName?: string;
  phoneNumber?: string;
  paymentMarkedAt?: Date | string | null;
  deliveryDate?: Date | string | null;
  deliverySlotTime?: string;
  batalOtomatis?: boolean;
}

export function AdminOrderActions({
  orderId,
  orderNumber,
  currentStatus,
  total,
  recipientName = "",
  phoneNumber = "",
  paymentMarkedAt = null,
  deliveryDate = null,
  deliverySlotTime = "",
  batalOtomatis = false,
}: AdminOrderActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const mounted = useMounted();

  // Dialog State
  const [showTerimaDialog, setShowTerimaDialog] = React.useState(false);
  const [showBatalDialog, setShowBatalDialog] = React.useState(false);
  const [showProgressDialog, setShowProgressDialog] = React.useState<{
    targetStatus: string;
    label: string;
  } | null>(null);

  const [alasanBatal, setAlasanBatal] = React.useState("");

  const handleUpdateStatus = async (keStatus: string, catatan?: string) => {
    setLoading(true);
    try {
      const res = await updateOrderStatusAdminAction({
        orderId,
        dariStatus: currentStatus,
        keStatus,
        catatan,
      });

      if (res.success) {
        notify.sukses(`Status pesanan berhasil diubah menjadi ${keStatus.replace("_", " ")}.`);
        setShowBatalDialog(false);
        setShowProgressDialog(null);
        router.refresh();
      } else {
        notify.peringatan(res.message || "Status pesanan sudah berubah. Muat ulang halaman.");
      }
    } catch {
      notify.galat("Gagal memproses aksi admin. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handlePulihkan = async () => {
    setLoading(true);
    try {
      const res = await pulihkanDanTerimaPesananAdminAction({ orderId });
      if (res.success) {
        if (phoneNumber) {
          const waLink = buatLinkWaNotifTerima({
            telepon: phoneNumber,
            nama: recipientName,
            nomorPesanan: orderNumber,
            total,
            deliveryDate,
            deliverySlotTime,
          });
          notify.sukses("Pesanan berhasil dipulihkan dan pembayaran diterima.", {
            action: {
              label: "Beri tahu pelanggan",
              onClick: () => window.open(waLink, "_blank"),
            },
            duration: 8000,
          });
        } else {
          notify.sukses("Pesanan berhasil dipulihkan dan pembayaran diterima.");
        }
        router.refresh();
      } else {
        notify.galat(res.message || "Pesanan tidak bisa dipulihkan.");
      }
    } catch {
      notify.galat("Terjadi kesalahan saat memulihkan pesanan.");
    } finally {
      setLoading(false);
    }
  };

  const waMintaBuktiLink = phoneNumber
    ? buatLinkWaMintaBuktiUlang({
        telepon: phoneNumber,
        nama: recipientName,
        nomorPesanan: orderNumber,
        total,
      })
    : null;

  const modalContent = mounted ? (
    <>
      {/* 1. Modal Dialog Terima Pembayaran (Shared) */}
      <AdminTerimaDialog
        isOpen={showTerimaDialog}
        onClose={() => setShowTerimaDialog(false)}
        orderId={orderId}
        orderNumber={orderNumber}
        recipientName={recipientName}
        total={total}
        paymentMarkedAt={paymentMarkedAt}
        phoneNumber={phoneNumber}
        deliveryDate={deliveryDate}
        deliverySlotTime={deliverySlotTime}
      />

      {/* 2. Modal Dialog Batalkan Pesanan */}
      {showBatalDialog &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-2 text-danger">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="text-h3">Batalkan Pesanan</h3>
              </div>
              <p className="text-body text-fg">
                Apakah Anda yakin ingin membatalkan pesanan <strong>{orderNumber}</strong>?
              </p>
              <p className="text-caption text-muted">Stok produk akan otomatis dikembalikan ke etalase.</p>
              <div className="space-y-1">
                <label className="text-caption font-semibold text-fg">Alasan Pembatalan (Wajib):</label>
                <textarea
                  rows={3}
                  value={alasanBatal}
                  onChange={(e) => setAlasanBatal(e.target.value)}
                  placeholder="Misal: Bukti pembayaran tidak valid atau stok rusak"
                  className="w-full rounded-lg border border-line bg-surface p-2.5 text-caption text-fg focus:border-primary focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={loading}
                  onClick={() => setShowBatalDialog(false)}
                >
                  Tutup
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={loading || !alasanBatal.trim()}
                  onClick={() => handleUpdateStatus("DIBATALKAN", alasanBatal)}
                >
                  {loading ? "Membatalkan..." : "Ya, Batalkan Pesanan"}
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 3. Modal Dialog Maju Status (Dikemas, Dikirim, Selesai) */}
      {showProgressDialog &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl space-y-4">
              <h3 className="text-h3 text-fg">{showProgressDialog.label}</h3>
              <p className="text-body text-fg">
                Ubah status pesanan <strong>{orderNumber}</strong> menjadi{" "}
                <strong className="text-primary">{showProgressDialog.targetStatus.replace("_", " ")}</strong>?
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={loading}
                  onClick={() => setShowProgressDialog(null)}
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={loading}
                  onClick={() =>
                    handleUpdateStatus(
                      showProgressDialog.targetStatus,
                      `Status diubah menjadi ${showProgressDialog.targetStatus} oleh admin`
                    )
                  }
                >
                  {loading ? "Menyimpan..." : "Lanjutkan"}
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  ) : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {/* 1. Status: MENUNGGU_PEMBAYARAN */}
        {currentStatus === "MENUNGGU_PEMBAYARAN" && (
          <>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setShowTerimaDialog(true)}
              className="btn-interaktif flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Terima Pembayaran
            </Button>

            {waMintaBuktiLink && (
              <a
                href={waMintaBuktiLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-interaktif inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface text-fg hover:bg-surface-2 text-caption font-semibold"
              >
                <MessageSquare className="w-4 h-4 text-primary" />
                Minta Bukti Ulang
              </a>
            )}

            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setShowBatalDialog(true)}
              className="btn-interaktif flex items-center gap-1.5"
            >
              <X className="w-4 h-4" />
              Tolak / Batalkan
            </Button>
          </>
        )}

        {/* 2. Status: DIBATALKAN dan batalOtomatis === true -> Pulihkan dan terima */}
        {currentStatus === "DIBATALKAN" && batalOtomatis && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={loading}
            onClick={handlePulihkan}
            className="btn-interaktif flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            {loading ? "Memulihkan..." : "Pulihkan dan terima pembayaran"}
          </Button>
        )}

        {/* 3. Status: DIPROSES -> Tandai Dikemas */}
        {currentStatus === "DIPROSES" && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() =>
              setShowProgressDialog({
                targetStatus: "DIKEMAS",
                label: "Tandai Dikemas",
              })
            }
            className="btn-interaktif flex items-center gap-1.5"
          >
            <Package className="w-4 h-4" />
            Tandai Dikemas
          </Button>
        )}

        {/* 4. Status: DIKEMAS -> Tandai Dikirim */}
        {currentStatus === "DIKEMAS" && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() =>
              setShowProgressDialog({
                targetStatus: "DIKIRIM",
                label: "Tandai Dikirim",
              })
            }
            className="btn-interaktif flex items-center gap-1.5"
          >
            <Truck className="w-4 h-4" />
            Tandai Dikirim
          </Button>
        )}

        {/* 5. Status: DIKIRIM -> Tandai Selesai */}
        {currentStatus === "DIKIRIM" && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() =>
              setShowProgressDialog({
                targetStatus: "SELESAI",
                label: "Tandai Selesai",
              })
            }
            className="btn-interaktif flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            Tandai Selesai
          </Button>
        )}
      </div>

      {modalContent}
    </>
  );
}
