import { ArrowRight, Github, Linkedin, Mail, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeHref } from "@/lib/validation";
import { Container, Reveal, SectionHeading } from "@/components/design-system";

const ContactSection = () => {
  const data = usePortfolioStore((state) => state.data.hero);
  const extra = usePortfolioStore((state) => state.data.contactExtra);

  const githubUrl = sanitizeHref(data.github);
  const linkedinUrl = sanitizeHref(data.linkedin);

  const contactItems = [
    data.email && {
      icon: Mail,
      label: "Email",
      value: data.email,
      href: `mailto:${data.email}`,
      external: false,
    },
    data.phone && {
      icon: Phone,
      label: "Phone",
      value: data.phone,
      href: `tel:${data.phone.replace(/[^+\d]/g, "")}`,
      external: false,
    },
    githubUrl && {
      icon: Github,
      label: "GitHub",
      value: githubUrl.replace(/https?:\/\/(www\.)?github\.com\//, "").replace(/\/$/, ""),
      href: githubUrl,
      external: true,
    },
    linkedinUrl && {
      icon: Linkedin,
      label: "LinkedIn",
      value: linkedinUrl.replace(/https?:\/\/(www\.)?linkedin\.com\/in\//, "").replace(/\/$/, ""),
      href: linkedinUrl,
      external: true,
    },
  ].filter(Boolean) as Array<{
    icon: typeof Mail;
    label: string;
    value: string;
    href: string;
    external: boolean;
  }>;

  return (
    <section id="contact" className="section-shell bg-background">
      <Container>
        <Reveal>
          <div className="surface-card p-8 md:p-12 lg:p-14 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <SectionHeading
                eyebrow="08 / Contact"
                title="Let's build something reliable together."
                description={extra.availability || "Open to full-stack engineering opportunities and collaborations."}
                className="mb-8"
              />
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary text-primary-foreground font-semibold text-sm shadow-glow hover:opacity-90 transition-opacity"
              >
                Send a message <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
              {contactItems.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  className="flex items-center gap-3.5 p-4 rounded-xl border border-border bg-surface/60 hover:border-primary/45 transition-all group"
                >
                  <div className="w-10 h-10 rounded-lg border border-border bg-card flex items-center justify-center text-primary shrink-0">
                    <item.icon size={17} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                      {item.label}
                    </p>
                    <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                      {item.value}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
};

export default ContactSection;
