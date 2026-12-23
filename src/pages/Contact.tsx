import React, { useState } from "react";
import { CheckCircle2, Clock, Github, Linkedin, Mail, MapPin, Phone, Send } from "lucide-react";
import { toast } from "sonner";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { saveContactMessage } from "@/lib/turso";
import { contactFormSchema, sanitizeHref } from "@/lib/validation";
import { Container, SectionHeading, SocialLink } from "@/components/design-system";

const Contact = () => {
  const hero = usePortfolioStore((state) => state.data.hero);
  const extra = usePortfolioStore((state) => state.data.contactExtra);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot spam trap
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const githubUrl = sanitizeHref(hero.github);
  const linkedinUrl = sanitizeHref(hero.linkedin);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitted(false);

    const validation = contactFormSchema.safeParse({
      name,
      email,
      subject,
      message,
      website,
    });

    if (!validation.success) {
      const errors: Record<string, string> = {};
      for (const issue of validation.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      toast.error(validation.error.issues[0]?.message || "Please check your inputs.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await saveContactMessage(
        validation.data.name,
        validation.data.email,
        validation.data.subject,
        validation.data.message,
        validation.data.website
      );
      if (result.success) {
        setSubmitted(true);
        toast.success(result.message || "Message sent successfully!");
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
        setWebsite("");
      } else {
        toast.error(result.message || "Failed to send message. Please try again.");
      }
    } catch {
      toast.error("Failed to send message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Container className="py-10">
      <SectionHeading
        eyebrow="Get In Touch"
        title="Contact"
        description="Interested in discussing a role, engineering collaboration, or project? Reach out directly."
        align="center"
      />

      <div className="grid lg:grid-cols-12 gap-8 max-w-5xl mx-auto">
        {/* Sidebar Details */}
        <aside className="lg:col-span-5 space-y-5">
          {extra.availability && (
            <div className="surface-card p-6 border-l-2 border-l-primary">
              <div className="flex items-start gap-3">
                <Clock className="text-primary shrink-0 mt-0.5" size={18} aria-hidden="true" />
                <div>
                  <p className="text-eyebrow text-primary mb-1.5">Availability</p>
                  <p className="text-sm font-medium text-foreground">{extra.availability}</p>
                  {extra.responseTime && (
                    <p className="text-xs text-muted-foreground font-mono mt-1.5">
                      {extra.responseTime}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="surface-card p-6 space-y-5">
            <h2 className="font-display font-semibold text-foreground text-base">Direct Channels</h2>

            <div className="space-y-4">
              {hero.email && (
                <a
                  href={`mailto:${hero.email}`}
                  className="flex items-center gap-3.5 text-muted-foreground hover:text-primary transition-colors group"
                >
                  <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center text-primary shrink-0">
                    <Mail size={16} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em]">Email</p>
                    <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                      {hero.email}
                    </p>
                  </div>
                </a>
              )}

              {hero.phone && (
                <a
                  href={`tel:${hero.phone.replace(/[^+\d]/g, "")}`}
                  className="flex items-center gap-3.5 text-muted-foreground hover:text-primary transition-colors group"
                >
                  <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center text-primary shrink-0">
                    <Phone size={16} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em]">Phone</p>
                    <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                      {hero.phone}
                    </p>
                  </div>
                </a>
              )}

              {extra.location && (
                <div className="flex items-center gap-3.5 text-muted-foreground">
                  <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center text-primary shrink-0">
                    <MapPin size={16} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em]">Location</p>
                    <p className="text-sm font-medium text-foreground">{extra.location.trim()}</p>
                  </div>
                </div>
              )}
            </div>

            {(githubUrl || linkedinUrl) && (
              <div className="flex items-center gap-2.5 pt-4 border-t border-border/60">
                {githubUrl && <SocialLink href={githubUrl} label="GitHub" icon={<Github size={16} />} />}
                {linkedinUrl && <SocialLink href={linkedinUrl} label="LinkedIn" icon={<Linkedin size={16} />} />}
              </div>
            )}
          </div>
        </aside>

        {/* Form */}
        <div className="lg:col-span-7">
          <div className="surface-card p-7 md:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-display font-semibold text-foreground">Send a Message</h2>
              <p className="text-xs text-muted-foreground mt-1">
                Fields marked with * are required. Validated client- and server-side.
              </p>
            </div>

            {submitted && (
              <div
                role="status"
                className="flex items-center gap-2.5 p-4 rounded-xl border border-success/30 bg-success/10 text-success text-sm"
              >
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>Your message has been delivered. Thank you for reaching out.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* Hidden honeypot */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="text-xs font-medium text-muted-foreground">
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    maxLength={120}
                    className="w-full h-11 px-3.5 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    required
                  />
                  {fieldErrors.name && <p className="text-xs text-error">{fieldErrors.name}</p>}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="text-xs font-medium text-muted-foreground">
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    maxLength={254}
                    className="w-full h-11 px-3.5 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    required
                  />
                  {fieldErrors.email && <p className="text-xs text-error">{fieldErrors.email}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-subject" className="text-xs font-medium text-muted-foreground">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Role inquiry, collaboration, feedback..."
                  maxLength={180}
                  className="w-full h-11 px-3.5 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                {fieldErrors.subject && <p className="text-xs text-error">{fieldErrors.subject}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-message" className="text-xs font-medium text-muted-foreground">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details about your inquiry..."
                  rows={5}
                  maxLength={4000}
                  className="w-full px-3.5 py-3 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring leading-relaxed"
                  required
                />
                {fieldErrors.message && <p className="text-xs text-error">{fieldErrors.message}</p>}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-glow hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  <Send size={14} aria-hidden="true" />
                  {isSubmitting ? "Sending..." : "Send Message"}
                </button>

                {hero.email && (
                  <a
                    href={`mailto:${hero.email}?subject=${encodeURIComponent(subject || "Portfolio Inquiry")}&body=${encodeURIComponent(`Hi ${hero.name},\n\n${message}\n\nFrom: ${name || ""} (${email || ""})`)}`}
                    className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full border border-border bg-surface text-foreground text-sm font-medium hover:border-primary/45 hover:text-primary transition-colors"
                  >
                    <Mail size={14} aria-hidden="true" />
                    Email App
                  </a>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </Container>
  );
};

export default Contact;
