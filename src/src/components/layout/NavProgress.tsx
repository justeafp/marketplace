"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

function NavProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const barRef = React.useRef<HTMLDivElement>(null);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const hideTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  // Selesai animasi saat navigasi tiba (pathname atau searchParams berubah)
  React.useEffect(() => {
    const el = barRef.current;
    if (!el) return;

    if (timerRef.current) clearTimeout(timerRef.current);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);

    // Langsung tuntaskan bar ke 100% lalu sembunyikan
    el.style.transitionDuration = "150ms";
    el.style.width = "100%";
    hideTimerRef.current = setTimeout(() => {
      if (el) {
        el.style.opacity = "0";
        setTimeout(() => {
          if (el) el.style.width = "0%";
        }, 150);
      }
    }, 180);
  }, [pathname, searchParams]);

  // Intersep klik pada link internal langsung di DOM untuk memicu visual progress
  React.useEffect(() => {
    function handleClick(e: MouseEvent) {
      const target = (e.target as HTMLElement).closest("a");
      if (!target) return;

      const href = target.getAttribute("href");
      if (!href) return;

      if (
        target.target === "_blank" ||
        target.hasAttribute("download") ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      if (
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }

      const currentUrl = window.location.pathname + window.location.search;
      if (href === currentUrl) return;

      const el = barRef.current;
      if (!el) return;

      if (timerRef.current) clearTimeout(timerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);

      el.style.transitionDuration = "0ms";
      el.style.width = "0%";
      el.style.opacity = "1";

      setTimeout(() => {
        if (el) {
          el.style.transitionDuration = "250ms";
          el.style.width = "30%";
        }
      }, 10);

      timerRef.current = setTimeout(() => {
        if (el) {
          el.style.transitionDuration = "400ms";
          el.style.width = "80%";
        }
      }, 150);
    }

    document.addEventListener("click", handleClick, { capture: true });
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
      if (timerRef.current) clearTimeout(timerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent pointer-events-none"
    >
      <div
        ref={barRef}
        className="h-full bg-primary transition-all ease-out"
        style={{
          width: "0%",
          opacity: 0,
        }}
      />
    </div>
  );
}

export function NavProgress() {
  return (
    <React.Suspense fallback={null}>
      <NavProgressBar />
    </React.Suspense>
  );
}
