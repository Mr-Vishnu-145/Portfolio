import React, { useRef } from "react";
import { ArrowDown, ArrowUpRight, Download, Github, Linkedin, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import AnimatedBackground from "./AnimatedBackground";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeHref, sanitizeMediaUrl } from "@/lib/validation";
import { Container, SocialLink } from "@/components/design-system";
import { EASE_CINEMATIC } from "@/lib/motion";

const HeroSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const data = usePortfolioStore((state) => state.data.hero);
  const avatarUrl = sanitizeMediaUrl(data.avatarUrl, false);
  const githubUrl = sanitizeHref(data.github);
  const linkedinUrl = sanitizeHref(data.linkedin);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 56]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0]);

  const handleDownloadResume = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}resume.pdf`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Vishnu_Resume.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      const fallbackLink = document.createElement("a");
      fallbackLink.href = `${import.meta.env.BASE_URL}resume.pdf`;
      fallbackLink.setAttribute("download", "Vishnu_Resume.pdf");
      fallbackLink.click();
    }
  };

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[100svh] flex items-center overflow-hidden bg-background"
    >
      {/* Subtle animated canvas backdrop */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <AnimatedBackground />
        {/* Restrained cinematic radial spotlight & bottom fade */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 25%, hsl(var(--primary) / 0.10), transparent 55%), linear-gradient(180deg, transparent 60%, hsl(var(--background)) 100%)",
          }}
        />
      </div>

      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className="relative z-10 w-full"
      >
        <Container className="pt-28 pb-20">
          <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
            {/* Avatar + Identity eyebrow */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_CINEMATIC }}
              className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full border border-border/80 bg-card/65 backdrop-blur-md mb-8"
            >
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt={`${data.name} ${data.lastName}`}
                className="w-6 h-6 rounded-full object-cover border border-primary/40"
              />
            )}
            <span className="text-eyebrow text-primary">
              Java Full-Stack Developer
            </span>
          </motion.div>

          {/* Primary Headline — immediate LCP render */}
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="text-display text-gradient-hero mb-6"
          >
            {data.name.trim()}{" "}
            <span className="text-primary">{data.lastName.trim()}</span>
          </motion.h1>

          {/* Introduction */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="text-body-lg text-muted-foreground max-w-2xl mb-10"
          >
            {data.description}
          </motion.p>

          {/* Primary & Secondary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center justify-center gap-3.5 mb-10"
          >
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 h-12 px-7 rounded-full bg-primary text-primary-foreground font-semibold text-sm shadow-glow hover:opacity-92 transition-all duration-300 hover:-translate-y-0.5"
            >
              View Projects
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>

            <a
              href={`${import.meta.env.BASE_URL}resume.pdf`}
              download="Vishnu_Resume.pdf"
              onClick={handleDownloadResume}
              className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-border bg-card/65 backdrop-blur-md text-foreground font-medium text-sm hover:border-primary/50 hover:text-primary transition-all duration-200"
            >
              <Download size={15} aria-hidden="true" />
              Resume
            </a>

            <Link
              to="/contact"
              className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-border/70 bg-transparent text-muted-foreground font-medium text-sm hover:border-primary/40 hover:text-foreground transition-all duration-200"
            >
              Contact
            </Link>
          </motion.div>

          {/* Social links */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.38 }}
            className="flex items-center justify-center gap-3"
          >
            {githubUrl && (
              <SocialLink href={githubUrl} label="GitHub Profile" icon={<Github size={17} />} />
            )}
            {linkedinUrl && (
              <SocialLink href={linkedinUrl} label="LinkedIn Profile" icon={<Linkedin size={17} />} />
            )}
            {data.email && (
              <SocialLink
                href={`mailto:${data.email}`}
                label="Send Email"
                external={false}
                icon={<Mail size={17} />}
              />
            )}
            </motion.div>
          </div>
        </Container>
      </motion.div>

      {/* Scroll indicator — uses scrollIntoView instead of href="#about" to avoid colliding with HashRouter */}
      <button
        type="button"
        onClick={() => document.getElementById("about")?.scrollIntoView({ behavior: "smooth" })}
        aria-label="Scroll to About section"
        className="absolute bottom-7 left-1/2 -translate-x-1/2 inline-flex flex-col items-center gap-2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
      >
        <span className="text-[10px] font-mono uppercase tracking-[0.2em]">Scroll</span>
        <ArrowDown size={15} className="animate-float" aria-hidden="true" />
      </button>
    </section>
  );
};

export default HeroSection;
