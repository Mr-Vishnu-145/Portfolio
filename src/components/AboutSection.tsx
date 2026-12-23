import { ArrowRight, Briefcase, Code2, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { Container, InfoCard, Reveal, SectionHeading, StaggerGrid, StaggerItem } from "@/components/design-system";

const AboutSection = () => {
  const data = usePortfolioStore((state) => state.data.about);

  const getIcon = (type: string) => {
    switch (type) {
      case "education":
        return <GraduationCap size={18} aria-hidden="true" />;
      case "focus":
        return <Code2 size={18} aria-hidden="true" />;
      case "lookingFor":
      default:
        return <Briefcase size={18} aria-hidden="true" />;
    }
  };

  return (
    <section id="about" className="section-shell bg-surface/40">
      <Container>
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <Reveal className="lg:col-span-5">
            <SectionHeading
              eyebrow="01 / About"
              title="Engineering clean, reliable full-stack systems."
              description={data.bio}
              className="mb-8"
            />

            {data.interests && data.interests.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-8">
                {data.interests.slice(0, 6).map((interest) => (
                  <span
                    key={interest}
                    className="px-3 py-1 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            )}

            <Link
              to="/about"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:gap-3 transition-all"
            >
              Read full profile <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </Reveal>

          <StaggerGrid className="lg:col-span-7 grid sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-3 gap-5">
            {data.highlights.map((item) => (
              <StaggerItem key={item.title}>
                <InfoCard
                  icon={getIcon(item.iconType)}
                  title={item.title}
                  description={item.desc}
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </Container>
    </section>
  );
};

export default AboutSection;
