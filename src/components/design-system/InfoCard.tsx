import React from "react";
import { cn } from "@/lib/utils";

export interface InfoCardProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  description?: string;
  meta?: React.ReactNode;
  interactive?: boolean;
}

export const InfoCard: React.FC<InfoCardProps> = ({
  icon,
  eyebrow,
  title,
  subtitle,
  description,
  meta,
  interactive = true,
  className,
  children,
  ...props
}) => (
  <div
    className={cn(
      "surface-card p-6 flex flex-col h-full",
      interactive && "surface-card-interactive hover:-translate-y-0.5",
      className
    )}
    {...props}
  >
    {(icon || meta) && (
      <div className="flex items-start justify-between gap-4 mb-5">
        {icon ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-primary">
            {icon}
          </div>
        ) : (
          <span />
        )}
        {meta && <div className="shrink-0">{meta}</div>}
      </div>
    )}

    {eyebrow && (
      <p className="text-eyebrow text-primary mb-2">{eyebrow}</p>
    )}
    <h3 className="text-subheading text-foreground">{title}</h3>
    {subtitle && (
      <p className="text-sm font-medium text-muted-foreground mt-1">{subtitle}</p>
    )}
    {description && (
      <p className="text-sm text-muted-foreground leading-relaxed mt-3 whitespace-pre-line">
        {description}
      </p>
    )}
    {children}
  </div>
);
