import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Cpu,
  Github,
  HelpCircle,
  Lightbulb,
  Shield,
  Tag,
  Users,
} from "lucide-react";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeHref, sanitizeMediaUrl } from "@/lib/validation";
import { Badge, Container, EmptyState } from "@/components/design-system";

const ProjectDetails = () => {
  const { id } = useParams<{ id: string }>();
  const projects = usePortfolioStore((state) => state.data.projects);
  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <Container size="narrow" className="py-24">
        <EmptyState
          icon={<AlertTriangle size={22} className="text-error" aria-hidden="true" />}
          title="Case study not found"
          description="The requested project ID does not exist or may have been removed."
          action={
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
            >
              <ArrowLeft size={14} aria-hidden="true" /> Back to Projects
            </Link>
          }
        />
      </Container>
    );
  }

  const currentIndex = projects.findIndex((p) => p.id === project.id);
  const nextProject =
    currentIndex !== -1 && projects.length > 1
      ? projects[(currentIndex + 1) % projects.length]
      : undefined;

  const safeLink = sanitizeHref(project.link);
  const safeImage = sanitizeMediaUrl(project.image, false);

  return (
    <Container className="py-10">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary mb-8 transition-colors"
      >
        <ArrowLeft size={14} aria-hidden="true" /> Back to Projects
      </Link>

      {/* Hero Card */}
      <article className="surface-card overflow-hidden mb-10">
        {safeImage && (
          <div className="aspect-[21/9] w-full overflow-hidden border-b border-border bg-surface">
            <img
              src={safeImage}
              alt={project.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-7 md:p-11 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Case Study</Badge>
            {project.status && <Badge variant="subtle">{project.status}</Badge>}
            {project.featured && <Badge variant="mono">Featured</Badge>}
          </div>

          <h1 className="text-section-title md:text-5xl text-foreground">{project.title}</h1>
          <p className="text-body-lg text-muted-foreground max-w-3xl">{project.desc}</p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 pt-6 border-t border-border/60">
            <div className="flex items-start gap-2.5">
              <Calendar className="text-primary shrink-0 mt-0.5" size={16} aria-hidden="true" />
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                  Timeline
                </p>
                <p className="text-xs font-semibold text-foreground mt-0.5">
                  {project.duration || "Not specified"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Users className="text-primary shrink-0 mt-0.5" size={16} aria-hidden="true" />
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                  Team Size
                </p>
                <p className="text-xs font-semibold text-foreground mt-0.5">
                  {project.teamSize || "Not specified"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Award className="text-primary shrink-0 mt-0.5" size={16} aria-hidden="true" />
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                  Role
                </p>
                <p className="text-xs font-semibold text-foreground mt-0.5">
                  {project.role || "Not specified"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Tag className="text-primary shrink-0 mt-0.5" size={16} aria-hidden="true" />
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                  Category
                </p>
                <p className="text-xs font-semibold text-foreground mt-0.5">
                  {project.subtitle || "Software"}
                </p>
              </div>
            </div>
          </div>

          {safeLink && (
            <div className="pt-4 flex flex-wrap gap-3">
              <a
                href={safeLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-primary text-primary-foreground text-xs font-semibold shadow-glow hover:opacity-90 transition-opacity"
              >
                <Github size={14} aria-hidden="true" />
                View Repository
              </a>
            </div>
          )}
        </div>
      </article>

      {/* Content + Sidebar */}
      <div className="grid lg:grid-cols-12 gap-8 mb-14">
        <div className="lg:col-span-8 space-y-6">
          {(project.problemStatement || project.businessGoal) && (
            <div className="surface-card p-6 md:p-7 space-y-6">
              {project.problemStatement && (
                <div>
                  <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2 mb-2.5">
                    <HelpCircle className="text-primary" size={18} aria-hidden="true" />
                    Problem Statement
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {project.problemStatement}
                  </p>
                </div>
              )}

              {project.businessGoal && (
                <div className={project.problemStatement ? "pt-6 border-t border-border/60" : ""}>
                  <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2 mb-2.5">
                    <CheckCircle2 className="text-primary" size={18} aria-hidden="true" />
                    Objective
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {project.businessGoal}
                  </p>
                </div>
              )}
            </div>
          )}

          {(project.architectureDiagram || project.folderStructure) && (
            <div className="surface-card p-6 md:p-7 space-y-6">
              <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
                <Cpu className="text-primary" size={18} aria-hidden="true" />
                Architecture & Structure
              </h2>

              {project.architectureDiagram && (
                <div>
                  <p className="text-eyebrow text-muted-foreground mb-2">Data Flow</p>
                  <pre className="p-4 rounded-xl bg-surface border border-border text-[11px] font-mono text-primary leading-relaxed overflow-x-auto whitespace-pre">
                    {project.architectureDiagram}
                  </pre>
                </div>
              )}

              {project.folderStructure && (
                <div>
                  <p className="text-eyebrow text-muted-foreground mb-2">Workspace Structure</p>
                  <pre className="p-4 rounded-xl bg-surface border border-border text-[11px] font-mono text-muted-foreground leading-relaxed overflow-x-auto whitespace-pre">
                    {project.folderStructure}
                  </pre>
                </div>
              )}
            </div>
          )}

          {(project.securityFeatures?.length || project.performanceOptimizations?.length) && (
            <div className="surface-card p-6 md:p-7 space-y-6">
              <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
                <Shield className="text-primary" size={18} aria-hidden="true" />
                Security & Performance
              </h2>

              <div className="grid md:grid-cols-2 gap-6">
                {project.securityFeatures && project.securityFeatures.length > 0 && (
                  <div>
                    <p className="text-eyebrow text-muted-foreground mb-3">Security</p>
                    <ul className="space-y-2">
                      {project.securityFeatures.map((feat, i) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {project.performanceOptimizations && project.performanceOptimizations.length > 0 && (
                  <div>
                    <p className="text-eyebrow text-muted-foreground mb-3">Performance</p>
                    <ul className="space-y-2">
                      {project.performanceOptimizations.map((opt, i) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />
                          <span>{opt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {project.challengesFaced && project.challengesFaced.length > 0 && (
            <div className="surface-card p-6 md:p-7 space-y-5">
              <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
                <Lightbulb className="text-primary" size={18} aria-hidden="true" />
                Challenges & Solutions
              </h2>
              <div className="space-y-4">
                {project.challengesFaced.map((challenge, i) => (
                  <div key={i} className="p-4 rounded-xl border border-border bg-surface/60 space-y-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-warning font-semibold">
                      Challenge #{i + 1}
                    </p>
                    <p className="text-sm text-foreground font-medium">{challenge}</p>
                    {project.solutionsImplemented?.[i] && (
                      <div className="pt-2 border-t border-border/50">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-primary font-semibold">
                          Solution
                        </p>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {project.solutionsImplemented[i]}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {project.lessonsLearned && project.lessonsLearned.length > 0 && (
            <div className="surface-card p-6 md:p-7 space-y-4">
              <h2 className="text-lg font-display font-semibold text-foreground">
                Key Takeaways
              </h2>
              <ul className="space-y-2">
                {project.lessonsLearned.map((lesson, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />
                    <span>{lesson}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="surface-card p-6 space-y-4">
            <h3 className="font-display font-semibold text-foreground">Technology Stack</h3>
            <div className="flex flex-wrap gap-2">
              {project.tech.map((t) => (
                <Badge key={t} variant="mono">
                  {t}
                </Badge>
              ))}
            </div>
          </div>

          {project.features.length > 0 && (
            <div className="surface-card p-6 space-y-4">
              <h3 className="font-display font-semibold text-foreground">Key Features</h3>
              <ul className="space-y-2.5">
                {project.features.map((feat, idx) => (
                  <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(project.authenticationFlow || project.testingStrategy || project.seoOptimization) && (
            <div className="surface-card p-6 space-y-4 text-sm">
              <h3 className="font-display font-semibold text-foreground">Engineering Notes</h3>
              {project.authenticationFlow && (
                <div>
                  <p className="text-eyebrow text-muted-foreground mb-1">Auth Flow</p>
                  <p className="text-muted-foreground">{project.authenticationFlow}</p>
                </div>
              )}
              {project.testingStrategy && (
                <div className="pt-3 border-t border-border/60">
                  <p className="text-eyebrow text-muted-foreground mb-1">Testing</p>
                  <p className="text-muted-foreground">{project.testingStrategy}</p>
                </div>
              )}
              {project.seoOptimization && (
                <div className="pt-3 border-t border-border/60">
                  <p className="text-eyebrow text-muted-foreground mb-1">SEO</p>
                  <p className="text-muted-foreground">{project.seoOptimization}</p>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Next Project */}
      {nextProject && (
        <div className="pt-10 border-t border-border">
          <div className="surface-card surface-card-interactive p-7 md:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <p className="text-eyebrow text-muted-foreground mb-2">Next Case Study</p>
              <h2 className="text-2xl font-display font-semibold text-foreground">
                {nextProject.title}
              </h2>
              <p className="text-sm text-muted-foreground mt-1.5 max-w-xl line-clamp-2">
                {nextProject.desc}
              </p>
            </div>
            <Link
              to={`/projects/${nextProject.id}`}
              className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-primary text-primary-foreground text-xs font-semibold shrink-0 hover:opacity-90"
            >
              Read Next <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </Container>
  );
};

export default ProjectDetails;
