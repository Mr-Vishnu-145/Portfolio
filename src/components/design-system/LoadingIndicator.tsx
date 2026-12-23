import React from "react";
import { cn } from "@/lib/utils";

export interface LoadingIndicatorProps {
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const spinnerSize = {
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-9 w-9 border-[3px]",
};

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  label = "Loading...",
  size = "md",
  className,
}) => (
  <div
    role="status"
    aria-live="polite"
    className={cn("inline-flex flex-col items-center justify-center gap-3", className)}
  >
    <span
      className={cn(
        "rounded-full border-primary/20 border-t-primary animate-spin",
        spinnerSize[size]
      )}
    />
    {label && (
      <span className="text-xs font-mono uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </span>
    )}
  </div>
);
