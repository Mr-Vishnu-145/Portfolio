import React from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => (
  <div
    className={cn(
      "surface-card border-dashed flex flex-col items-center justify-center text-center px-6 py-12 gap-3",
      className
    )}
  >
    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-muted-foreground">
      {icon ?? <Inbox size={20} aria-hidden="true" />}
    </div>
    <h3 className="text-base font-display font-semibold text-foreground">{title}</h3>
    {description && (
      <p className="text-sm text-muted-foreground max-w-md">{description}</p>
    )}
    {action && <div className="mt-2">{action}</div>}
  </div>
);
