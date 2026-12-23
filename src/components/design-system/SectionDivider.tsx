import React from "react";
import { cn } from "@/lib/utils";

export interface SectionDividerProps extends React.HTMLAttributes<HTMLDivElement> {
  subtle?: boolean;
}

export const SectionDivider: React.FC<SectionDividerProps> = ({
  subtle = false,
  className,
  ...props
}) => (
  <div
    role="separator"
    aria-orientation="horizontal"
    className={cn(
      subtle ? "h-px w-full bg-border/60" : "hairline-divider",
      className
    )}
    {...props}
  />
);
