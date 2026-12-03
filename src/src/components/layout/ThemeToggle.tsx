"use client";

import * as React from "react";
import { Sun, Moon } from "lucide-react";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): "terang" | "gelap" {
  const tersimpan = localStorage.getItem("tema");
  if (tersimpan === "gelap") return "gelap";
  if (tersimpan === "terang") return "terang";
  return document.documentElement.classList.contains("dark") ? "gelap" : "terang";
}

function getServerSnapshot(): "terang" | "gelap" {
  return "terang";
}

export function ThemeToggle() {
  const tema = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  function toggle() {
    const berikutnya = tema === "gelap" ? "terang" : "gelap";
    localStorage.setItem("tema", berikutnya);
    
    // Tambahkan class tema-ganti selama 250ms untuk transisi warna halus
    document.documentElement.classList.add("tema-ganti");
    document.documentElement.classList.toggle("dark", berikutnya === "gelap");
    setTimeout(() => {
      document.documentElement.classList.remove("tema-ganti");
    }, 250);

    window.dispatchEvent(new Event("storage"));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Ganti tema"
      className="btn-interaktif w-10 h-10 rounded-lg flex items-center justify-center text-muted hover:text-fg hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {tema === "gelap" ? (
        <Sun className="w-5 h-5" />
      ) : (
        <Moon className="w-5 h-5" />
      )}
    </button>
  );
}
