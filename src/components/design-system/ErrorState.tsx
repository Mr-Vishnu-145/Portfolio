import React from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  title?: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Something went wrong",
  description,
  action,
  className,
}) => (
  <div
    role="alert"
    className={cn(
      "rounded-xl border border-error/30 bg-error/5 px-6 py-8 flex flex-col items-center text-center gap-3",
      className
    )}
  >
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-error/10 text-error">
      <AlertCircle size={20} aria-hidden="true" />
    </div>
    <h3 className="text-base font-display font-semibold text-foreground">{title}</h3>
    <p className="text-sm text-muted-foreground max-w-md">{description}</p>
    {action && <div className="mt-2">{action}</div>}
  </div>
);
