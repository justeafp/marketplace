"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Clock, Check } from "lucide-react";
import { DELIVERY_SLOTS, DeliverySlot } from "@/lib/schemas";
import { cn } from "@/lib/utils";

function setSlotCookie(slotId: string) {
  if (typeof document !== "undefined") {
    document.cookie = `rensth_delivery_slot=${slotId}; path=/; max-age=2592000; SameSite=Lax`;
  }
}

export function DeliverySlotPicker({ initialSlot = "pagi" }: { initialSlot?: string }) {
  const router = useRouter();
  const [selectedSlot, setSelectedSlot] = React.useState<string>(initialSlot);
  const [isOpen, setIsOpen] = React.useState(false);

  const activeSlot = DELIVERY_SLOTS.find((s) => s.id === selectedSlot) || DELIVERY_SLOTS[0];

  const handleSelect = (slotId: DeliverySlot) => {
    setSelectedSlot(slotId);
    setSlotCookie(slotId);
    setIsOpen(false);
    router.refresh();
  };

  return (
    <div className="relative w-full">
      <div className="flex items-center justify-between p-3 bg-surface border border-border-line rounded-lg">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-primary-light flex items-center justify-center text-primary shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-caption text-text-muted">Jadwal Kirim Terpilih</div>
            <div className="text-body font-semibold text-text-main flex items-center gap-1.5">
              <span>Slot {activeSlot.label} ({activeSlot.timeWindow})</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="px-3 py-1.5 text-caption font-semibold text-primary hover:bg-primary-light rounded-md border border-primary/20 transition-colors"
        >
          {isOpen ? "Tutup" : "Ubah"}
        </button>
      </div>

      {isOpen && (
        <div className="mt-2 p-3 bg-surface border border-border-line rounded-lg shadow-sm space-y-2">
          <div className="text-caption font-medium text-text-muted mb-1">
            Pilih waktu pengiriman belanjaan Anda:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {DELIVERY_SLOTS.map((slot) => {
              const isSelected = selectedSlot === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => handleSelect(slot.id)}
                  className={cn(
                    "p-2.5 text-left rounded-lg border transition-all text-xs flex flex-col justify-between min-h-[64px]",
                    isSelected
                      ? "border-primary bg-primary-light/50 ring-1 ring-primary"
                      : "border-border-line bg-canvas hover:border-primary/40"
                  )}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <span className="font-bold text-text-main">
                      Slot {slot.label}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-primary" />}
                  </div>
                  <span className="text-text-main font-medium">{slot.timeWindow}</span>
                  <span className="text-[11px] text-text-muted mt-0.5">{slot.orderCutoff}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
