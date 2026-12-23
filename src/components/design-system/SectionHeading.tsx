import React from "react";
import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  align?: "left" | "center";
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}) => (
  <div
    className={cn(
      "mb-12 md:mb-16 space-y-4",
      align === "center" ? "text-center mx-auto max-w-2xl" : "max-w-2xl",
      className
    )}
  >
    {eyebrow && (
      <p className="text-eyebrow text-primary">{eyebrow}</p>
    )}
    <h2 className="text-section-title text-foreground">{title}</h2>
    {description && (
      <p className="text-body-lg text-muted-foreground">{description}</p>
    )}
  </div>
);
