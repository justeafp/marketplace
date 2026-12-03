import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "primary" | "promo" | "neutral" | "danger";
}

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-caption font-medium",
        variant === "neutral" && "bg-fg/10 text-muted",
        variant === "primary" && "bg-primary-soft text-primary",
        variant === "promo" && "bg-promo text-promo-fg font-semibold",
        variant === "danger" && "bg-danger/15 text-danger",
        className
      )}
      {...props}
    />
  );
}
