import * as React from "react";
import { cn } from "@/lib/utils";

export type CardProps = React.HTMLAttributes<HTMLDivElement>;

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "bg-surface rounded-xl border border-line overflow-hidden transition-transform duration-150 hover:scale-[1.01]",
        className
      )}
      {...props}
    />
  );
}
