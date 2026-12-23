import { Award, BookOpen, Calendar, GraduationCap, Layers, Users } from "lucide-react";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { Badge, Container, EmptyState, SectionHeading } from "@/components/design-system";

const Education = () => {
  const educationList = usePortfolioStore((state) => state.data.education);

  return (
    <Container size="narrow" className="py-10">
      <SectionHeading
        eyebrow="Academics"
        title="Education"
        description="Degrees, coursework, academic projects, and campus involvement."
        align="center"
      />

      {educationList.length > 0 ? (
        <div className="space-y-8">
          {educationList.map((edu, idx) => (
            <article key={edu.id || edu.college + idx} className="surface-card p-6 md:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-border/60">
                <div className="flex gap-4">
                  <div className="w-11 h-11 rounded-xl border border-border bg-surface flex items-center justify-center text-primary shrink-0">
                    <GraduationCap size={22} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-xl font-display font-semibold text-foreground leading-snug">
                      {edu.college}
                    </h2>
                    <p className="text-sm font-medium text-primary mt-0.5">
                      {edu.degree}
                      {edu.department ? ` — ${edu.department}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                    <Calendar size={12} aria-hidden="true" /> {edu.duration}
                  </span>
                  {edu.cgpa && (
                    <Badge variant="accent" className="font-mono gap-1">
                      <Award size={11} aria-hidden="true" /> CGPA {edu.cgpa}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {edu.relevantCoursework.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-display font-semibold text-foreground flex items-center gap-2">
                      <BookOpen size={15} className="text-primary" aria-hidden="true" />
                      Relevant Coursework
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {edu.relevantCoursework.map((course) => (
                        <div
                          key={course}
                          className="px-3 py-2 rounded-lg bg-surface border border-border text-xs text-muted-foreground"
                        >
                          {course}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-5">
                  {edu.projects.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="text-sm font-display font-semibold text-foreground flex items-center gap-2">
                        <Layers size={15} className="text-primary" aria-hidden="true" />
                        Academic Projects
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {edu.projects.map((proj) => (
                          <Badge key={proj} variant="subtle">
                            {proj}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {edu.achievements.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="text-sm font-display font-semibold text-foreground flex items-center gap-2">
                        <Award size={15} className="text-primary" aria-hidden="true" />
                        Highlights
                      </h3>
                      <ul className="space-y-1.5">
                        {edu.achievements.map((ach, i) => (
                          <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-1.5" />
                            <span>{ach}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {(edu.activities.length > 0 || edu.certificates.length > 0) && (
                <div className="grid md:grid-cols-2 gap-6 pt-5 border-t border-border/60">
                  {edu.activities.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-eyebrow text-muted-foreground flex items-center gap-1.5">
                        <Users size={11} aria-hidden="true" /> Activities
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {edu.activities.map((act) => (
                          <Badge key={act} variant="mono">
                            {act}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {edu.certificates.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-eyebrow text-muted-foreground flex items-center gap-1.5">
                        <Award size={11} aria-hidden="true" /> Course Certificates
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {edu.certificates.map((cert) => (
                          <Badge key={cert} variant="mono">
                            {cert}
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
        <EmptyState title="No education records yet" description="Add records in the Admin CMS." />
      )}
    </Container>
  );
};

export default Education;
