import React from "react";
import { cn } from "@/lib/utils";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: "sm" | "md" | "lg";
  variant?: "outline" | "ghost" | "surface";
}

const sizeMap = {
  sm: "h-8 w-8 rounded-lg",
  md: "h-10 w-10 rounded-xl",
  lg: "h-11 w-11 rounded-full",
};

const variantMap = {
  outline:
    "border border-border bg-transparent text-foreground hover:border-primary/50 hover:text-primary",
  ghost:
    "bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
  surface:
    "border border-border bg-card text-foreground hover:border-primary/50 hover:text-primary shadow-2xs",
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, size = "md", variant = "outline", className, children, ...props }, ref) => (
    <button
      ref={ref}
      type={props.type ?? "button"}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        sizeMap[size],
        variantMap[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
);

IconButton.displayName = "IconButton";
