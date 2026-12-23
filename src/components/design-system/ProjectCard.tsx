import React, { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface ProjectCardProps {
  category?: string;
  title: string;
  description: string;
  tech: string[];
  imageUrl?: string;
  imageAlt?: string;
  featured?: boolean;
  status?: string;
  footer?: React.ReactNode;
  onCardClick?: () => void;
  enableTilt?: boolean;
  className?: string;
}

const MAX_TILT_DEG = 4;

const canUsePointerTilt = () => {
  if (typeof window === "undefined") return false;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return finePointer && !reducedMotion;
};

export const ProjectCard: React.FC<ProjectCardProps> = ({
  category,
  title,
  description,
  tech,
  imageUrl,
  imageAlt,
  featured,
  status,
  footer,
  onCardClick,
  enableTilt = true,
  className,
}) => {
  const cardRef = useRef<HTMLElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!enableTilt || !canUsePointerTilt() || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 2 * MAX_TILT_DEG;
    const rotateX = (0.5 - y) * 2 * MAX_TILT_DEG;

    cardRef.current.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`;
    cardRef.current.style.setProperty("--spot-x", `${(x * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--spot-y", `${(y * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--spot-opacity", "1");
  };

  const handleMouseLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = "";
    cardRef.current.style.setProperty("--spot-opacity", "0");
  };

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onCardClick}
      style={{ transformStyle: "preserve-3d", willChange: "transform" }}
      className={cn(
        "group relative surface-card surface-card-interactive overflow-hidden flex flex-col h-full transition-transform duration-300 ease-out",
        onCardClick && "cursor-pointer",
        className
      )}
    >
      {/* Subtle pointer-tracking border/surface spotlight (desktop fine pointer only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: "var(--spot-opacity, 0)",
          background:
            "radial-gradient(360px circle at var(--spot-x, 50%) var(--spot-y, 50%), hsl(var(--primary) / 0.11), transparent 60%)",
        }}
      />

      {imageUrl && (
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-surface">
          <img
            src={imageUrl}
            alt={imageAlt || title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </div>
      )}

      <div className="relative z-20 p-6 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            {category && <span className="text-eyebrow text-primary">{category}</span>}
            {featured && <Badge variant="accent">Featured</Badge>}
            {status && <Badge variant="subtle">{status}</Badge>}
          </div>
          <ArrowUpRight
            size={18}
            aria-hidden="true"
            className="shrink-0 text-muted-foreground transition-transform duration-300 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </div>

        <h3 className="text-xl font-display font-semibold text-foreground tracking-tight group-hover:text-primary transition-colors">
          {title}
        </h3>

        <p className="text-sm text-muted-foreground leading-relaxed mt-2.5 mb-5 line-clamp-3 flex-1">
          {description}
        </p>

        <div className="flex flex-wrap gap-1.5 mb-5">
          {tech.slice(0, 5).map((item) => (
            <Badge key={item} variant="mono">
              {item}
            </Badge>
          ))}
          {tech.length > 5 && (
            <Badge variant="subtle" className="font-mono text-[11px] px-2 py-0.5 rounded-md">
              +{tech.length - 5}
            </Badge>
          )}
        </div>

        {footer && (
          <div className="pt-4 border-t border-border/70 flex items-center gap-3 mt-auto">
            {footer}
          </div>
        )}
      </div>
    </article>
  );
};
