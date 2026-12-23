import { ArrowRight, Briefcase, Calendar, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { Container, InfoCard, Reveal, SectionHeading, StaggerGrid, StaggerItem } from "@/components/design-system";

const ExperienceSection = () => {
  const data = usePortfolioStore((state) => state.data.experience);

  return (
    <section id="experience" className="section-shell bg-background">
      <Container>
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
            <SectionHeading
              eyebrow="04 / Experience"
              title="Roles & Leadership"
              description="Hands-on engineering roles, academic project leadership, and collaborative delivery."
              className="mb-0"
            />
            {data.length > 0 && (
              <Link
                to="/experience"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:gap-3 transition-all shrink-0"
              >
                Full timeline <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </Reveal>

        <StaggerGrid className="grid md:grid-cols-2 gap-6">
          {data.slice(0, 4).map((exp, i) => (
            <StaggerItem key={exp.id || exp.companyName + i}>
              <InfoCard
                icon={<Briefcase size={18} aria-hidden="true" />}
                title={exp.role}
                subtitle={exp.companyName}
                description={exp.responsibilities?.[0]}
                meta={
                  <div className="flex flex-col items-end gap-1 text-[11px] font-mono text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={11} aria-hidden="true" /> {exp.duration}
                    </span>
                    {exp.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={11} aria-hidden="true" /> {exp.location}
                      </span>
                    )}
                  </div>
                }
              >
                {exp.technologiesUsed && exp.technologiesUsed.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-5 pt-4 border-t border-border/60">
                    {exp.technologiesUsed.slice(0, 5).map((tech) => (
                      <span
                        key={tech}
                        className="px-2 py-0.5 rounded-md border border-border bg-surface text-[11px] font-mono text-muted-foreground"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </InfoCard>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </Container>
    </section>
  );
};

export default ExperienceSection;
