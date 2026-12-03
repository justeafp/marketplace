import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";

export function AdminCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Card className={`p-4 sm:p-5 ${className}`}>{children}</Card>;
}

export function AdminEmpty({ pesan }: { pesan: string }) {
  return (
    <Card className="p-10 text-center">
      <p className="text-body text-muted">{pesan}</p>
    </Card>
  );
}
