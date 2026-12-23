import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  opacity: number;
}

const MAX_DIST = 140;
const MAX_DIST_SQ = MAX_DIST * MAX_DIST;
const MOUSE_RADIUS = 180;
const MOUSE_RADIUS_SQ = MOUSE_RADIUS * MOUSE_RADIUS;

/**
 * Optimized cinematic canvas backdrop:
 * - DPR-capped (<= 2) for sharp rendering without GPU waste
 * - Lower particle budget on mobile screens
 * - Squared-distance math (avoids unnecessary Math.sqrt calls)
 * - Pauses when tab is hidden or scrolled out of view
 * - Respects prefers-reduced-motion (renders static gradient frame only)
 */
const AnimatedBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const isDark = () => document.documentElement.classList.contains("dark");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let animationId: number | null = null;
    let isPageVisible = document.visibilityState === "visible";
    let isInViewport = true;
    let resizeTimer: number | undefined;
    let particles: Particle[] = [];

    const mouse = { x: -1000, y: -1000 };

    const buildParticles = () => {
      const isCompact = width < 768;
      const maxCount = isCompact ? 24 : 52;
      const count = Math.min(maxCount, Math.max(14, Math.floor((width * height) / 26000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 1.4 + 0.8,
        opacity: Math.random() * 0.38 + 0.14,
      }));
    };

    const drawBackdrop = (dark: boolean) => {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      if (dark) {
        grad.addColorStop(0, "hsl(240, 6%, 4%)");
        grad.addColorStop(0.5, "hsl(220, 8%, 6%)");
        grad.addColorStop(1, "hsl(240, 6%, 4%)");
      } else {
        grad.addColorStop(0, "hsl(40, 14%, 97%)");
        grad.addColorStop(0.5, "hsl(165, 18%, 94%)");
        grad.addColorStop(1, "hsl(40, 14%, 96%)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
      if (prefersReducedMotion) {
        drawBackdrop(isDark());
      }
    };

    const renderFrame = () => {
      const dark = isDark();
      drawBackdrop(dark);

      const dotHue = dark ? "165, 56%, 50%" : "165, 72%, 26%";

      for (const p of particles) {
        if (isFinePointer) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < MOUSE_RADIUS_SQ && dSq > 25) {
            const dist = Math.sqrt(dSq);
            const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS;
            p.vx += (dx / dist) * force * 0.08;
            p.vy += (dy / dist) * force * 0.08;
          }
        }

        p.vx *= 0.99;
        p.vy *= 0.99;
        // Maintain gentle ambient drift
        if (Math.abs(p.vx) < 0.08) p.vx += (Math.random() - 0.5) * 0.02;
        if (Math.abs(p.vy) < 0.08) p.vy += (Math.random() - 0.5) * 0.02;

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${dotHue}, ${p.opacity})`;
        ctx.fill();
      }

      ctx.lineWidth = 0.6;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < MAX_DIST_SQ) {
            const alpha = (1 - dSq / MAX_DIST_SQ) * (dark ? 0.16 : 0.12);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `hsla(${dotHue}, ${alpha})`;
            ctx.stroke();
          }
        }
      }
    };

    const stopLoop = () => {
      if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }
    };

    const startLoop = () => {
      if (prefersReducedMotion || animationId !== null || !isPageVisible || !isInViewport) {
        return;
      }
      const tick = () => {
        renderFrame();
        animationId = requestAnimationFrame(tick);
      };
      animationId = requestAnimationFrame(tick);
    };

    resize();
    if (prefersReducedMotion) {
      drawBackdrop(isDark());
    } else {
      startLoop();
    }

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isFinePointer) return;
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    const onMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };

    const onVisibilityChange = () => {
      isPageVisible = document.visibilityState === "visible";
      if (isPageVisible) startLoop();
      else stopLoop();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isInViewport = entry.isIntersecting;
        if (isInViewport) startLoop();
        else stopLoop();
      },
      { threshold: 0 }
    );
    io.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      if (prefersReducedMotion) drawBackdrop(isDark());
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("resize", onResize, { passive: true });
    if (isFinePointer && !prefersReducedMotion) {
      window.addEventListener("mousemove", onMouseMove, { passive: true });
      document.addEventListener("mouseleave", onMouseLeave);
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stopLoop();
      window.clearTimeout(resizeTimer);
      io.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />;
};

export default AnimatedBackground;
