import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "promo" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors duration-150 select-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          "disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed",
          size === "sm" && "h-9 px-3 text-caption rounded-[10px] min-h-[36px]",
          size === "md" && "h-11 px-4 text-body rounded-[10px] min-h-[44px]",
          size === "lg" && "h-12 px-6 text-body rounded-[10px] min-h-[48px]",
          variant === "primary" &&
            "bg-primary text-primary-fg hover:bg-primary/90 active:bg-primary/80",
          variant === "secondary" &&
            "bg-primary-soft text-primary hover:bg-primary-soft/80",
          variant === "outline" &&
            "border border-line bg-surface text-fg hover:bg-fg/5",
          variant === "ghost" &&
            "text-fg hover:bg-fg/5",
          variant === "promo" &&
            "bg-promo text-promo-fg hover:bg-promo/90",
          variant === "danger" &&
            "bg-danger text-white hover:bg-danger/90 active:bg-danger/80",
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
