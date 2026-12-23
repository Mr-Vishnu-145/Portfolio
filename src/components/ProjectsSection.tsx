import { ArrowRight, ExternalLink, Github } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeHref, sanitizeMediaUrl } from "@/lib/validation";
import { Container, ProjectCard, Reveal, SectionHeading, StaggerGrid, StaggerItem } from "@/components/design-system";

const ProjectsSection = () => {
  const projects = usePortfolioStore((state) => state.data.projects);
  const featuredProjects = projects.filter((p) => p.featured);
  const displayProjects = featuredProjects.length > 0 ? featuredProjects : projects.slice(0, 4);

  return (
    <section id="projects" className="section-shell bg-background">
      <Container>
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
            <SectionHeading
              eyebrow="02 / Selected Work"
              title="Featured Projects"
              description="Production-oriented applications built with Java, Spring Boot, React, and relational databases."
              className="mb-0"
            />
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:gap-3 transition-all shrink-0"
            >
              All {projects.length} projects <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        <StaggerGrid className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayProjects.map((project, i) => {
            const safeLink = sanitizeHref(project.link);
            const safeImage = sanitizeMediaUrl(project.image, false);

            return (
              <StaggerItem key={project.id || project.title + i}>
                <ProjectCard
                  category={project.subtitle}
                  title={project.title}
                  description={project.desc}
                  tech={project.tech}
                  imageUrl={safeImage}
                  featured={project.featured}
                  status={project.status}
                  footer={
                    <>
                      {project.id && (
                        <Link
                          to={`/projects/${project.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:text-primary transition-colors"
                        >
                          Case Study <ExternalLink size={12} aria-hidden="true" />
                        </Link>
                      )}
                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
                        >
                          <Github size={13} aria-hidden="true" />
                          Repository
                        </a>
                      )}
                    </>
                  }
                />
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </Container>
    </section>
  );
};

export default ProjectsSection;
