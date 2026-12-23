import { ArrowUp, Github, Linkedin, Mail } from "lucide-react";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeHref } from "@/lib/validation";
import { Container, SocialLink } from "@/components/design-system";

const Footer = () => {
  const hero = usePortfolioStore((state) => state.data.hero);
  const year = new Date().getFullYear();
  const githubUrl = sanitizeHref(hero.github);
  const linkedinUrl = sanitizeHref(hero.linkedin);

  return (
    <footer className="border-t border-border bg-surface/60">
      <Container className="py-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <p className="font-display font-semibold text-base text-foreground tracking-tight">
              {hero.name} {hero.lastName}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Java Full-Stack Developer &middot; &copy; {year} All rights reserved.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {githubUrl && (
              <SocialLink
                href={githubUrl}
                label="GitHub"
                icon={<Github size={16} />}
                className="h-9 w-9"
              />
            )}
            {linkedinUrl && (
              <SocialLink
                href={linkedinUrl}
                label="LinkedIn"
                icon={<Linkedin size={16} />}
                className="h-9 w-9"
              />
            )}
            {hero.email && (
              <SocialLink
                href={`mailto:${hero.email}`}
                label="Email"
                external={false}
                icon={<Mail size={16} />}
                className="h-9 w-9"
              />
            )}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label="Back to top"
              className="ml-2 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
            >
              <ArrowUp size={13} aria-hidden="true" />
              Top
            </button>
          </div>
        </div>
      </Container>
    </footer>
  );
};

export default Footer;
