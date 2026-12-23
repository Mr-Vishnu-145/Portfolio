import React from "react";
import {
  ArrowRight,
  Compass,
  Download,
  Github,
  GraduationCap,
  Linkedin,
  Mail,
  Phone,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeHref, sanitizeMediaUrl } from "@/lib/validation";
import {
  Badge,
  Container,
  InfoCard,
  SectionHeading,
  SocialLink,
} from "@/components/design-system";

const About = () => {
  const portfolio = usePortfolioStore((state) => state.data);
  const { about: data, hero, education, projects, skills, certifications, achievements } = portfolio;

  const uniqueSkills = new Set<string>();
  skills.forEach((c) => c.skills.forEach((s) => uniqueSkills.add(s)));

  const avatarUrl = sanitizeMediaUrl(hero.avatarUrl, false);
  const githubUrl = sanitizeHref(hero.github);
  const linkedinUrl = sanitizeHref(hero.linkedin);

  const handleDownloadResume = async (e: React.MouseEvent<HTMLButtonElement>) => {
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

  // Real computed metrics only — zero fabricated stats
  const metrics = [
    { label: "Projects Built", value: String(projects.length) },
    { label: "Technologies", value: String(uniqueSkills.size) },
    { label: "Certifications", value: String(certifications.length) },
    { label: "Achievements", value: String(achievements.length) },
  ];

  return (
    <Container className="py-10 space-y-16">
      <SectionHeading
        eyebrow="Profile"
        title="About Me"
        description="Background, engineering focus, technical interests, and learning progression."
        align="center"
        className="mb-4"
      />

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Profile Card */}
        <aside className="lg:col-span-4 surface-card p-7 text-center flex flex-col items-center">
          <div className="w-28 h-28 rounded-full border border-primary/30 bg-surface flex items-center justify-center overflow-hidden mb-5">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`${hero.name} ${hero.lastName}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-3xl font-display font-bold text-primary">
                {hero.name.charAt(0)}
                {hero.lastName.charAt(0)}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-display font-semibold text-foreground">
            {hero.name} {hero.lastName}
          </h1>
          <p className="text-eyebrow text-primary mt-2">Java Full-Stack Developer</p>
          <p className="text-sm text-muted-foreground leading-relaxed mt-4">
            {hero.description}
          </p>

          <div className="flex items-center justify-center gap-2.5 mt-6 pt-6 border-t border-border w-full">
            {githubUrl && <SocialLink href={githubUrl} label="GitHub" icon={<Github size={16} />} />}
            {linkedinUrl && <SocialLink href={linkedinUrl} label="LinkedIn" icon={<Linkedin size={16} />} />}
            {hero.email && (
              <SocialLink
                href={`mailto:${hero.email}`}
                label="Email"
                external={false}
                icon={<Mail size={16} />}
              />
            )}
            {hero.phone && (
              <SocialLink
                href={`tel:${hero.phone.replace(/[^+\d]/g, "")}`}
                label="Phone"
                external={false}
                icon={<Phone size={16} />}
              />
            )}
          </div>

          <button
            type="button"
            onClick={handleDownloadResume}
            className="w-full mt-6 inline-flex items-center justify-center gap-2 h-11 rounded-full bg-primary text-primary-foreground font-semibold text-sm shadow-glow hover:opacity-90 transition-opacity"
          >
            <Download size={15} aria-hidden="true" />
            Download Resume
          </button>
        </aside>

        {/* Narrative Content */}
        <div className="lg:col-span-8 space-y-6">
          <div className="surface-card p-7 md:p-8 space-y-7">
            {data.objective && (
              <div>
                <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2 mb-3">
                  <Target className="text-primary" size={18} aria-hidden="true" />
                  Career Focus
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed bg-surface/60 border border-border rounded-xl p-4">
                  {data.objective}
                </p>
              </div>
            )}

            <div>
              <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2 mb-3">
                <Compass className="text-primary" size={18} aria-hidden="true" />
                Engineering Approach
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{data.bio}</p>
              {data.journey && (
                <p className="text-sm text-muted-foreground leading-relaxed mt-3">
                  {data.journey}
                </p>
              )}
            </div>

            {data.interests && data.interests.length > 0 && (
              <div>
                <h3 className="text-eyebrow text-muted-foreground mb-3">Technical Interests</h3>
                <div className="flex flex-wrap gap-2">
                  {data.interests.map((interest) => (
                    <Badge key={interest} variant="subtle" className="px-3 py-1 font-normal">
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Real Computed Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {metrics.map((metric) => (
              <div key={metric.label} className="surface-card p-5 text-center">
                <p className="text-3xl font-display font-bold text-primary">{metric.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{metric.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Learning Timeline + Academic Summary */}
      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          <h2 className="text-2xl font-display font-semibold text-foreground mb-6">
            Learning Timeline
          </h2>
          {data.learningTimeline && data.learningTimeline.length > 0 ? (
            <div className="relative border-l border-border pl-7 space-y-8 ml-2">
              {data.learningTimeline.map((item, idx) => (
                <div key={item.title + idx} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[35px] top-1.5 w-3.5 h-3.5 rounded-full bg-background border-2 border-primary"
                  />
                  <p className="text-xs font-mono text-primary font-medium">{item.date}</p>
                  <h3 className="text-base font-display font-semibold text-foreground mt-1">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mt-1">{item.desc}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No learning milestones listed yet.</p>
          )}
        </div>

        <div className="lg:col-span-4">
          <h2 className="text-2xl font-display font-semibold text-foreground mb-6">
            Education
          </h2>
          {education.length > 0 ? (
            <InfoCard
              icon={<GraduationCap size={20} aria-hidden="true" />}
              title={education[0].college}
              subtitle={`${education[0].degree}${education[0].department ? ` — ${education[0].department}` : ""}`}
            >
              <div className="space-y-1.5 mt-4 text-xs font-mono text-muted-foreground">
                {education[0].duration && <p>{education[0].duration}</p>}
                {education[0].cgpa && <p className="text-primary font-semibold">CGPA: {education[0].cgpa}</p>}
              </div>
              <div className="mt-5 pt-4 border-t border-border/60">
                <Link
                  to="/education"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:gap-2.5 transition-all"
                >
                  View Education <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </InfoCard>
          ) : (
            <p className="text-sm text-muted-foreground">Education details not provided yet.</p>
          )}
        </div>
      </div>
    </Container>
  );
};

export default About;
