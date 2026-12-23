import React from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface SkillCardProps {
  title: string;
  icon?: React.ReactNode;
  skills: string[];
  className?: string;
}

export const SkillCard: React.FC<SkillCardProps> = ({
  title,
  icon,
  skills,
  className,
}) => (
  <div
    className={cn(
      "surface-card surface-card-interactive p-6 flex flex-col h-full",
      className
    )}
  >
    <div className="flex items-center gap-3 mb-5">
      {icon && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-primary">
          {icon}
        </div>
      )}
      <h3 className="text-base font-display font-semibold text-foreground tracking-tight">
        {title}
      </h3>
    </div>

    <div className="flex flex-wrap gap-2 mt-auto">
      {skills.map((skill) => (
        <Badge key={skill} variant="subtle" className="font-mono text-[11px] font-medium px-2.5 py-1">
          {skill}
        </Badge>
      ))}
    </div>
  </div>
);
