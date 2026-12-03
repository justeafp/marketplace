"use client";

export function CopyKoordinatButton({ lat, lng }: { lat: number; lng: number }) {
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(`${lat},${lng}`);
      }}
      className="text-caption text-muted hover:text-fg transition-colors"
    >
      Salin koordinat
    </button>
  );
}
