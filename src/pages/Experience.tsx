import { Award, Briefcase, Calendar, CheckCircle2, MapPin } from "lucide-react";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { Badge, Container, EmptyState, SectionHeading } from "@/components/design-system";

const Experience = () => {
  const experienceList = usePortfolioStore((state) => state.data.experience);

  return (
    <Container size="narrow" className="py-10">
      <SectionHeading
        eyebrow="Timeline"
        title="Experience"
        description="Engineering leadership, academic development groups, and collaborative software delivery."
        align="center"
      />

      {experienceList.length > 0 ? (
        <div className="relative border-l border-border pl-6 md:pl-9 space-y-10 ml-3">
          {experienceList.map((exp, idx) => (
            <article key={exp.id || exp.companyName + idx} className="relative surface-card p-6 md:p-7 space-y-5">
              <div
                aria-hidden="true"
                className="absolute -left-[37px] md:-left-[49px] top-6 w-6 h-6 rounded-full bg-background border-2 border-primary flex items-center justify-center"
              >
                <Briefcase className="text-primary" size={11} />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-border/60">
                <div>
                  <h2 className="text-xl font-display font-semibold text-foreground leading-snug">
                    {exp.role}
                  </h2>
                  <p className="text-sm font-medium text-primary mt-0.5">{exp.companyName}</p>
                </div>

                <div className="flex flex-col sm:items-end gap-1 text-xs font-mono text-muted-foreground shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={12} aria-hidden="true" /> {exp.duration}
                  </span>
                  {exp.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={12} aria-hidden="true" /> {exp.location}
                    </span>
                  )}
                </div>
              </div>

              {exp.responsibilities.length > 0 && (
                <div>
                  <p className="text-eyebrow text-muted-foreground mb-3">Responsibilities</p>
                  <ul className="space-y-2">
                    {exp.responsibilities.map((resp, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2.5 leading-relaxed">
                        <CheckCircle2 className="text-primary shrink-0 mt-1" size={14} aria-hidden="true" />
                        <span>{resp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {exp.achievements.length > 0 && (
                <div className="p-4 rounded-xl bg-surface/60 border border-border space-y-2">
                  <p className="text-eyebrow text-primary flex items-center gap-1.5">
                    <Award size={12} aria-hidden="true" /> Outcomes
                  </p>
                  <ul className="space-y-1.5">
                    {exp.achievements.map((ach, i) => (
                      <li key={i} className="text-sm text-foreground flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />
                        <span>{ach}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(exp.technologiesUsed.length > 0 || exp.skillsGained.length > 0) && (
                <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-border/60">
                  {exp.technologiesUsed.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-eyebrow text-muted-foreground">Technologies</p>
                      <div className="flex flex-wrap gap-1.5">
                        {exp.technologiesUsed.map((tech) => (
                          <Badge key={tech} variant="mono">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {exp.skillsGained.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-eyebrow text-muted-foreground">Skills Gained</p>
                      <div className="flex flex-wrap gap-1.5">
                        {exp.skillsGained.map((skill) => (
                          <Badge key={skill} variant="subtle" className="font-normal">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="No experience entries yet" description="Add roles in the Admin CMS." />
      )}
    </Container>
  );
};

export default Experience;
