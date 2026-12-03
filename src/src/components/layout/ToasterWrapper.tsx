"use client";

import { Toaster as SonnerToaster } from "sonner";

export function ToasterWrapper() {
  return (
    <>
      {/* Toast untuk Desktop: Kanan atas di bawah header */}
      <div className="hidden md:block">
        <SonnerToaster
          position="top-right"
          visibleToasts={3}
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                "flex items-center gap-3 w-full max-w-sm p-3.5 rounded-xl bg-surface text-fg border border-line shadow-lg font-sans text-body transition-all duration-200 border-l-[3px]",
              success: "border-l-primary",
              error: "border-l-danger",
              warning: "border-l-warning",
              info: "border-l-muted",
              actionButton:
                "px-2.5 py-1 text-caption font-semibold rounded-md bg-primary text-primary-fg hover:opacity-90 transition-opacity ml-auto shrink-0",
              cancelButton:
                "px-2.5 py-1 text-caption font-semibold rounded-md bg-surface-2 text-fg hover:bg-line transition-colors ml-auto shrink-0",
            },
          }}
          style={
            {
              top: "4rem", // di bawah header (h-14)
              right: "1rem",
            } as React.CSSProperties
          }
        />
      </div>

      {/* Toast untuk Mobile: Bawah tengah di atas navigasi bawah */}
      <div className="md:hidden">
        <SonnerToaster
          position="bottom-center"
          visibleToasts={3}
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                "flex items-center gap-2.5 w-full max-w-[92vw] p-3 rounded-xl bg-surface text-fg border border-line shadow-lg font-sans text-body transition-all duration-200 border-l-[3px]",
              success: "border-l-primary",
              error: "border-l-danger",
              warning: "border-l-warning",
              info: "border-l-muted",
              actionButton:
                "px-2.5 py-1 text-caption font-semibold rounded-md bg-primary text-primary-fg hover:opacity-90 transition-opacity ml-auto shrink-0",
              cancelButton:
                "px-2.5 py-1 text-caption font-semibold rounded-md bg-surface-2 text-fg hover:bg-line transition-colors ml-auto shrink-0",
            },
          }}
          style={
            {
              bottom: "calc(4rem + env(safe-area-inset-bottom, 0px))", // di atas bottom nav h-14
            } as React.CSSProperties
          }
        />
      </div>
    </>
  );
}
