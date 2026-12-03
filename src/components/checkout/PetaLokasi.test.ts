import { describe, it, expect, vi } from "vitest";

// Leaflet mengakses document/window saat modul dimuat; cukup di-mock karena
// test ini hanya menguji handler Enter yang diekspor (komponen tidak dirender).
vi.mock("leaflet", () => ({
  default: {
    map: vi.fn(),
    tileLayer: vi.fn(),
  },
}));

import { tanganiEnterPencarian } from "./PetaLokasi";

/**
 * PetaLokasi dirender di dalam form AlamatFormModal. Browser memicu submit
 * form induk ketika Enter ditekan di input, KECUALI handler keydown
 * memanggil preventDefault. Fungsi ini mensimulasikan perilaku browser itu.
 */
function simulasiTekanKunci(
  key: string,
  onCari: () => void,
  onSubmitFormLuar: () => void
) {
  let defaultPrevented = false;
  tanganiEnterPencarian(
    { key, preventDefault: () => (defaultPrevented = true) },
    onCari
  );
  if (!defaultPrevented) onSubmitFormLuar();
}

describe("PetaLokasi — Enter di kolom cari (di dalam form induk)", () => {
  it("Enter tidak memanggil onSubmit form luar, hanya pencarian", () => {
    const onSubmitFormLuar = vi.fn();
    const onCari = vi.fn();

    simulasiTekanKunci("Enter", onCari, onSubmitFormLuar);

    expect(onCari).toHaveBeenCalledTimes(1);
    expect(onSubmitFormLuar).not.toHaveBeenCalled();
  });

  it("kunci selain Enter tidak memicu pencarian (submit form induk tetap berlaku)", () => {
    const onSubmitFormLuar = vi.fn();
    const onCari = vi.fn();

    simulasiTekanKunci("a", onCari, onSubmitFormLuar);

    expect(onCari).not.toHaveBeenCalled();
    // Tombol non-Enter tidak dicegah — form induk tetap bisa disimpan.
    expect(onSubmitFormLuar).toHaveBeenCalledTimes(1);
  });
});
