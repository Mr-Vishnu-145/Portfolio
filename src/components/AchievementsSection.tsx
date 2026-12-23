import { ArrowRight, Calendar, ExternalLink, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeHref } from "@/lib/validation";
import { Badge, Container, InfoCard, Reveal, SectionHeading, StaggerGrid, StaggerItem } from "@/components/design-system";

const AchievementsSection = () => {
  const data = usePortfolioStore((state) => state.data.achievements);

  return (
    <section id="achievements" className="section-shell bg-background">
      <Container>
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
            <SectionHeading
              eyebrow="06 / Recognition"
              title="Key Achievements"
              description="Competitions, hackathons, open-source contributions, and campus leadership."
              className="mb-0"
            />
            {data.length > 0 && (
              <Link
                to="/achievements"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:gap-3 transition-all shrink-0"
              >
                All achievements <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </Reveal>

        <StaggerGrid className="grid md:grid-cols-2 gap-6">
          {data.slice(0, 4).map((ach, i) => {
            const safeLink = sanitizeHref(ach.link);
            return (
              <StaggerItem key={ach.id || ach.title + i}>
                <InfoCard
                  icon={<Trophy size={18} aria-hidden="true" />}
                  title={ach.title}
                  subtitle={ach.organization}
                  description={ach.description}
                  meta={<Badge variant="accent">{ach.category}</Badge>}
                >
                  <div className="flex items-center justify-between gap-4 mt-5 pt-4 border-t border-border/60 text-xs font-mono text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={12} aria-hidden="true" /> {ach.date}
                    </span>
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary font-medium hover:underline"
                      >
                        Details <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </InfoCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </Container>
    </section>
  );
};

export default AchievementsSection;
