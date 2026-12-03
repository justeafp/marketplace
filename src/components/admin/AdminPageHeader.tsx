import type { ReactNode } from "react";

export function AdminPageHeader({
  judul,
  deskripsi,
  aksi,
}: {
  judul: string;
  deskripsi?: string;
  aksi?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
      <div className="space-y-1">
        <h1 className="text-h1 text-fg">{judul}</h1>
        {deskripsi ? <p className="text-caption text-muted">{deskripsi}</p> : null}
      </div>
      {aksi}
    </div>
  );
}
