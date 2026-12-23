import React from "react";
import { cn } from "@/lib/utils";

export interface SocialLinkProps {
  href: string;
  label: string;
  icon: React.ReactNode;
  external?: boolean;
  className?: string;
}

export const SocialLink: React.FC<SocialLinkProps> = ({
  href,
  label,
  icon,
  external = true,
  className,
}) => (
  <a
    href={href}
    aria-label={label}
    title={label}
    target={external ? "_blank" : undefined}
    rel={external ? "noopener noreferrer" : undefined}
    className={cn(
      "inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/70 text-muted-foreground transition-all duration-200 hover:border-primary/50 hover:text-primary hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className
    )}
  >
    {icon}
  </a>
);
