"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { updateOrderStatusAdminAction } from "@/app/actions/order";
import { formatRupiah } from "@/lib/format";
import { notify } from "@/lib/notify";
import { Check, X, Package, Truck, CheckCircle2 } from "lucide-react";

interface AdminOrderActionsProps {
  orderId: string;
  orderNumber: string;
  currentStatus: string;
  total: number;
}

export function AdminOrderActions({
  orderId,
  orderNumber,
  currentStatus,
  total,
}: AdminOrderActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  // Dialog State
  const [showTerimaDialog, setShowTerimaDialog] = React.useState(false);
  const [showBatalDialog, setShowBatalDialog] = React.useState(false);
  const [showProgressDialog, setShowProgressDialog] = React.useState<{
    targetStatus: string;
    label: string;
  } | null>(null);

  const [alasanBatal, setAlasanBatal] = React.useState("");

  const handleUpdateStatus = async (
    keStatus: string,
    catatan?: string
  ) => {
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
        setShowTerimaDialog(false);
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

  return (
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

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowBatalDialog(true)}
            className="btn-interaktif flex items-center gap-1.5 text-danger border-danger/30 hover:bg-danger-soft"
          >
            <X className="w-4 h-4" />
            Batalkan Pesanan
          </Button>
        </>
      )}

      {/* 2. Status: DIPROSES -> Tandai Dikemas */}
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

      {/* 3. Status: DIKEMAS -> Tandai Dikirim */}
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

      {/* 4. Status: DIKIRIM -> Tandai Selesai */}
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

      {/* Modal Dialog Terima Pembayaran */}
      {showTerimaDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/50 anim-masuk">
          <div className="w-full max-w-md p-6 bg-surface rounded-xl border border-line shadow-xl space-y-4">
            <h3 className="text-h3 text-fg">Konfirmasi Terima Pembayaran</h3>
            <p className="text-body text-fg">
              Terima pembayaran <strong className="text-primary tabular-nums">{formatRupiah(total)}</strong> untuk{" "}
              <strong>{orderNumber}</strong>?
            </p>
            <p className="text-caption text-muted bg-surface-2 p-3 rounded-lg">
              Cocokkan dengan mutasi rekening bank atau notifikasi e-wallet sebelum menerima.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={loading}
                onClick={() => setShowTerimaDialog(false)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={loading}
                onClick={() => handleUpdateStatus("DIPROSES", "Pembayaran diterima oleh admin")}
              >
                {loading ? "Menyimpan..." : "Ya, Terima Pembayaran"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Dialog Batalkan Pesanan */}
      {showBatalDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/50 anim-masuk">
          <div className="w-full max-w-md p-6 bg-surface rounded-xl border border-line shadow-xl space-y-4">
            <h3 className="text-h3 text-danger">Batalkan Pesanan</h3>
            <p className="text-body text-fg">
              Apakah Anda yakin ingin membatalkan pesanan <strong>{orderNumber}</strong>?
            </p>
            <div className="space-y-1.5">
              <label className="block text-caption font-semibold text-fg">
                Alasan Pembatalan (Wajib, maks 200 karakter):
              </label>
              <input
                type="text"
                maxLength={200}
                required
                value={alasanBatal}
                onChange={(e) => setAlasanBatal(e.target.value)}
                placeholder="Contoh: Bukti transfer tidak valid / melebihi batas bayar"
                className="w-full h-10 px-3 bg-bg border border-line rounded-[10px] text-body text-fg focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <span className="text-[11px] text-muted block text-right">
                {alasanBatal.length}/200
              </span>
            </div>
            <p className="text-caption text-muted bg-surface-2 p-3 rounded-lg">
              Jika pelanggan sudah membayar, kembalikan dananya secara manual atau minta pesan ulang.
            </p>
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
                variant="primary"
                size="sm"
                disabled={loading || !alasanBatal.trim()}
                className="bg-danger hover:bg-danger/90 text-primary-fg"
                onClick={() => handleUpdateStatus("DIBATALKAN", alasanBatal.trim())}
              >
                {loading ? "Membatalkan..." : "Batalkan Pesanan"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Dialog Maju Status (Dikemas, Dikirim, Selesai) */}
      {showProgressDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/50 anim-masuk">
          <div className="w-full max-w-md p-6 bg-surface rounded-xl border border-line shadow-xl space-y-4">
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
        </div>
      )}
    </div>
  );
}
