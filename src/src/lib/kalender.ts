import "server-only";

import { prisma } from "@/lib/prisma";
import { DELIVERY_SLOTS, DeliverySlot } from "@/lib/schemas";
import { ambilPengaturan } from "@/lib/pengaturan";

export interface SlotAvailability {
  id: DeliverySlot;
  label: string;
  timeWindow: string;
  orderCutoff: string;
  status: "TERSEDIA" | "TUTUP" | "PENUH";
  statusText: string;
}

export interface DayAvailability {
  dateStr: string; // YYYY-MM-DD
  dayName: string;
  displayDate: string;
  isHoliday: boolean;
  holidayReason?: string;
  isAvailable: boolean;
  slots: SlotAvailability[];
}

/**
 * Format string tanggal YYYY-MM-DD di zona waktu Asia/Jakarta
 */
export function getTodayStrWIB(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts; // format en-CA menghasilkan YYYY-MM-DD
}

/**
 * Mengambil ketersediaan slot dan kalender kirim untuk seluruh rentang hari
 */
export async function ambilKetersediaanKalender(
  maksHari?: number
): Promise<{ days: DayAvailability[]; todayStr: string; maxDaysAhead: number }> {
  const settings = await ambilPengaturan();
  const maxDaysAhead = maksHari ?? settings.maxDaysAhead;
  const todayStr = getTodayStrWIB();

  // Ambil daftar tanggal libur
  const holidays = await prisma.tanggalLibur.findMany();
  const holidayMap = new Map<string, string>();
  for (const h of holidays) {
    const dStr = h.date.toISOString().slice(0, 10);
    holidayMap.set(dStr, h.reason);
  }

  // Waktu sekarang di WIB
  const now = new Date();
  const currentHourWIB = parseInt(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      hour: "numeric",
      hour12: false,
    }).format(now),
    10
  );

  const days: DayAvailability[] = [];

  // Rentang: besok (offset 1) sampai maxDaysAhead
  for (let offset = 1; offset <= maxDaysAhead; offset++) {
    const targetDate = new Date(Date.now() + offset * 24 * 60 * 60 * 1000);
    const dateStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(targetDate);

    const dayName = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
    }).format(targetDate);

    const displayDate = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(targetDate);

    const holidayReason = holidayMap.get(dateStr);
    const isHoliday = Boolean(holidayReason);

    const slots: SlotAvailability[] = DELIVERY_SLOTS.map((s) => {
      if (isHoliday) {
        return {
          id: s.id,
          label: s.label,
          timeWindow: s.timeWindow,
          orderCutoff: s.orderCutoff,
          status: "TUTUP",
          statusText: "Libur",
        };
      }

      // Aturan batas jam pesan (Fase 2):
      // Pagi: pesan sebelum 21:00 WIB kemarin
      // Siang: pesan sebelum 07:00 WIB hari H
      // Sore: pesan sebelum 11:00 WIB hari H
      let isCutoff = false;
      let jamBatas = "";

      if (offset === 1) {
        // Pengiriman besok
        if (s.id === "pagi" && currentHourWIB >= 21) {
          isCutoff = true;
          jamBatas = "21:00";
        }
      }

      if (isCutoff) {
        return {
          id: s.id,
          label: s.label,
          timeWindow: s.timeWindow,
          orderCutoff: s.orderCutoff,
          status: "TUTUP",
          statusText: `Tutup (batas pesan ${jamBatas} WIB)`,
        };
      }

      return {
        id: s.id,
        label: s.label,
        timeWindow: s.timeWindow,
        orderCutoff: s.orderCutoff,
        status: "TERSEDIA",
        statusText: "Tersedia",
      };
    });

    const isAvailable = !isHoliday && slots.some((s) => s.status === "TERSEDIA");

    days.push({
      dateStr,
      dayName,
      displayDate,
      isHoliday,
      holidayReason,
      isAvailable,
      slots,
    });
  }

  return { days, todayStr, maxDaysAhead };
}
