"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { DeliverySlot } from "@/lib/schemas";

export interface KalenderKirimProps {
  days: Array<{
    dateStr: string;
    dayName: string;
    displayDate: string;
    isHoliday: boolean;
    holidayReason?: string;
    isAvailable: boolean;
    slots: Array<{
      id: DeliverySlot;
      label: string;
      timeWindow: string;
      orderCutoff: string;
      status: "TERSEDIA" | "TUTUP" | "PENUH";
      statusText: string;
    }>;
  }>;
  selectedDateStr: string;
  selectedSlotId: DeliverySlot;
  onSelect: (dateStr: string, slotId: DeliverySlot) => void;
}

export function KalenderKirim({
  days,
  selectedDateStr,
  selectedSlotId,
  onSelect,
}: KalenderKirimProps) {
  // Ambil tanggal pertama yang valid jika selectedDateStr belum cocok
  const activeDay = days.find((d) => d.dateStr === selectedDateStr) || days.find((d) => d.isAvailable) || days[0];

  const [currentMonth, setCurrentMonth] = React.useState(() => {
    return activeDay?.dateStr ? new Date(activeDay.dateStr).getMonth() : 10;
  });
  const [currentYear, setCurrentYear] = React.useState(() => {
    return activeDay?.dateStr ? new Date(activeDay.dateStr).getFullYear() : 2026;
  });

  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const dayMap = new Map(days.map((d) => [d.dateStr, d]));

  // Navigasi bulan
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Grid kalender (Pekan mulai Senin: Sen, Sel, Rab, Kam, Jum, Sab, Min)
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Minggu
  // Konversi agar Senin = 0, Minggu = 6
  const startDayCol = (firstDayOfMonth + 6) % 7;
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  // Pintasan: Besok (days[0]) dan Lusa (days[1])
  const besok = days[0];
  const lusa = days[1];

  const handleDateClick = (dStr: string) => {
    const dayItem = dayMap.get(dStr);
    if (!dayItem || !dayItem.isAvailable) return;
    // Pilih slot pertama yang tersedia
    const firstAvailableSlot = dayItem.slots.find((s) => s.status === "TERSEDIA")?.id || "pagi";
    onSelect(dStr, firstAvailableSlot);
  };

  const handleSlotClick = (slotId: DeliverySlot) => {
    if (!activeDay) return;
    const targetSlot = activeDay.slots.find((s) => s.id === slotId);
    if (targetSlot?.status !== "TERSEDIA") return;
    onSelect(activeDay.dateStr, slotId);
  };

  return (
    <div className="space-y-4">
      {/* Chip Pintasan Besok dan Lusa */}
      <div className="flex items-center gap-2">
        <span className="text-caption text-muted">Pintasan:</span>
        {besok && (
          <button
            type="button"
            disabled={!besok.isAvailable}
            onClick={() => handleDateClick(besok.dateStr)}
            className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-caption font-semibold transition-colors flex items-center gap-1.5 ${
              activeDay?.dateStr === besok.dateStr
                ? "bg-primary text-primary-fg"
                : "bg-surface-2 text-fg hover:bg-surface border border-line disabled:opacity-40"
            }`}
          >
            <span>Besok ({besok.dayName})</span>
          </button>
        )}
        {lusa && (
          <button
            type="button"
            disabled={!lusa.isAvailable}
            onClick={() => handleDateClick(lusa.dateStr)}
            className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-caption font-semibold transition-colors flex items-center gap-1.5 ${
              activeDay?.dateStr === lusa.dateStr
                ? "bg-primary text-primary-fg"
                : "bg-surface-2 text-fg hover:bg-surface border border-line disabled:opacity-40"
            }`}
          >
            <span>Lusa ({lusa.dayName})</span>
          </button>
        )}
      </div>

      {/* Header Kalender Bulan */}
      <div className="p-4 bg-surface rounded-xl border border-line space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-body font-semibold text-fg">
            {monthNames[currentMonth]} {currentYear}
          </h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan sebelumnya"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-surface-2 text-fg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan berikutnya"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-surface-2 text-fg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Nama Hari (Mulai Senin) */}
        <div className="grid grid-cols-7 gap-1 text-center text-caption font-medium text-muted">
          <span>Sen</span>
          <span>Sel</span>
          <span>Rab</span>
          <span>Kam</span>
          <span>Jum</span>
          <span>Sab</span>
          <span>Min</span>
        </div>

        {/* Grid Hari dalam Bulan */}
        <div className="grid grid-cols-7 gap-1">
          {/* Slot kosong sebelum tanggal 1 */}
          {Array.from({ length: startDayCol }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[44px]" />
          ))}

          {/* Tanggal 1 s.d. akhir bulan */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dateNum = i + 1;
            const yyyy = currentYear;
            const mm = String(currentMonth + 1).padStart(2, "0");
            const dd = String(dateNum).padStart(2, "0");
            const dStr = `${yyyy}-${mm}-${dd}`;

            const dayItem = dayMap.get(dStr);
            const isSelected = activeDay?.dateStr === dStr;
            const isAvailable = Boolean(dayItem && dayItem.isAvailable);
            const isHoliday = Boolean(dayItem && dayItem.isHoliday);

            let ariaLabel = `${dateNum} ${monthNames[currentMonth]} ${currentYear}`;
            if (isHoliday) ariaLabel += `, Libur: ${dayItem?.holidayReason}`;
            else if (isAvailable) ariaLabel += ", Tersedia";
            else ariaLabel += ", Tidak tersedia";

            return (
              <button
                key={dStr}
                type="button"
                disabled={!isAvailable}
                onClick={() => handleDateClick(dStr)}
                aria-label={ariaLabel}
                aria-disabled={!isAvailable}
                className={`min-h-[44px] w-full rounded-lg text-caption font-medium flex flex-col items-center justify-center transition-colors ${
                  isSelected
                    ? "bg-primary text-primary-fg font-bold"
                    : isAvailable
                    ? "bg-surface hover:bg-surface-2 text-fg border border-line"
                    : isHoliday
                    ? "bg-danger-soft text-danger/80 cursor-not-allowed opacity-60"
                    : "text-muted/40 cursor-not-allowed"
                }`}
              >
                <span>{dateNum}</span>
                {isHoliday && <span className="text-[9px] leading-tight">Libur</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pilihan Slot Pengiriman untuk Hari Terpilih */}
      {activeDay && (
        <div className="space-y-2">
          <div className="text-caption font-semibold text-fg">
            Pilih Slot Jam Pengiriman ({activeDay.dayName}, {activeDay.displayDate}):
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {activeDay.slots.map((slot) => {
              const isSelected = selectedSlotId === slot.id;
              const isSlotAvailable = slot.status === "TERSEDIA";

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!isSlotAvailable}
                  onClick={() => handleSlotClick(slot.id)}
                  className={`min-h-[44px] p-3 rounded-xl border text-left transition-colors flex flex-col justify-between ${
                    isSelected
                      ? "border-primary bg-primary-soft text-primary ring-2 ring-primary"
                      : isSlotAvailable
                      ? "border-line bg-surface hover:bg-surface-2 text-fg"
                      : "border-line bg-surface-2 text-muted opacity-60 cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-semibold text-caption">Slot {slot.label}</span>
                    {isSelected && <Check className="w-4 h-4 text-primary" />}
                  </div>
                  <div className="text-body font-bold mt-0.5">{slot.timeWindow}</div>
                  <div className="text-[11px] mt-1 text-muted">
                    {slot.statusText}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
