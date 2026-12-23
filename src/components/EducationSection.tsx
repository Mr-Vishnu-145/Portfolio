import { ArrowRight, Award, Calendar, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { Badge, Container, InfoCard, Reveal, SectionHeading, StaggerGrid, StaggerItem } from "@/components/design-system";

const EducationSection = () => {
  const data = usePortfolioStore((state) => state.data.education);

  return (
    <section id="education" className="section-shell bg-surface/40">
      <Container>
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
            <SectionHeading
              eyebrow="05 / Education"
              title="Academic Foundation"
              description="Formal computer science and information technology coursework."
              className="mb-0"
            />
            {data.length > 0 && (
              <Link
                to="/education"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:gap-3 transition-all shrink-0"
              >
                Academic details <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </Reveal>

        <StaggerGrid className="space-y-6">
          {data.slice(0, 2).map((edu, i) => (
            <StaggerItem key={edu.id || edu.college + i}>
              <InfoCard
                icon={<GraduationCap size={20} aria-hidden="true" />}
                title={edu.degree}
                subtitle={`${edu.department} — ${edu.college}`}
                meta={
                  <div className="flex flex-col items-end gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                      <Calendar size={12} aria-hidden="true" /> {edu.duration}
                    </span>
                    {edu.cgpa && (
                      <Badge variant="accent" className="font-mono gap-1">
                        <Award size={11} aria-hidden="true" /> CGPA {edu.cgpa}
                      </Badge>
                    )}
                  </div>
                }
              >
                {edu.relevantCoursework && edu.relevantCoursework.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-border/60">
                    {edu.relevantCoursework.slice(0, 6).map((course) => (
                      <Badge key={course} variant="subtle" className="font-normal">
                        {course}
                      </Badge>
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

export default EducationSection;
