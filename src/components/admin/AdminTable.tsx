import type { ReactNode } from "react";
import { OrderStatus } from "@/lib/order";

interface AdminTableProps {
  headers: string[];
  children: ReactNode;
  kartuMobile: ReactNode;
}

export function AdminTable({ headers, children, kartuMobile }: AdminTableProps) {
  return (
    <>
      <div className="hidden md:block overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full text-left text-body border-collapse">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-caption text-muted font-medium">
              {headers.map((h) => <th key={h} className="p-3.5 whitespace-nowrap">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-caption">{children}</tbody>
        </table>
      </div>
      <div className="md:hidden space-y-3">{kartuMobile}</div>
    </>
  );
}

export function AdminStatusBadge({ status }: { status: string }) {
  const gaya =
    status === OrderStatus.MENUNGGU_PEMBAYARAN
      ? "bg-warning-soft text-warning"
      : status === OrderStatus.DIBATALKAN
        ? "bg-danger-soft text-danger"
        : status === OrderStatus.SELESAI
          ? "bg-primary text-primary-fg"
          : "bg-primary-soft text-primary";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-caption font-semibold ${gaya}`}>
      {status.replace("_", " ")}
    </span>
  );
}
