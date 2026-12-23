import { useState } from "react";
import { BookOpen, Filter, Github, Layers, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeHref, sanitizeMediaUrl } from "@/lib/validation";
import {
  Container,
  EmptyState,
  ProjectCard,
  SectionHeading,
} from "@/components/design-system";

const Projects = () => {
  const projects = usePortfolioStore((state) => state.data.projects);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTech, setSelectedTech] = useState<string>("All");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"featured" | "name">("featured");
  const [visibleCount, setVisibleCount] = useState(6);

  const uniqueTechs = ["All", ...Array.from(new Set(projects.flatMap((p) => p.tech)))];
  const uniqueCategories = [
    "All",
    ...Array.from(new Set(projects.map((p) => p.subtitle).filter(Boolean))),
  ];

  const filteredProjects = projects
    .filter((project) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        project.title.toLowerCase().includes(q) ||
        project.desc.toLowerCase().includes(q) ||
        project.tech.some((t) => t.toLowerCase().includes(q));
      const matchesTech = selectedTech === "All" || project.tech.includes(selectedTech);
      const matchesCategory = selectedCategory === "All" || project.subtitle === selectedCategory;
      return matchesSearch && matchesTech && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "featured") {
        if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
      }
      return a.title.localeCompare(b.title);
    });

  return (
    <Container className="py-10">
      <SectionHeading
        eyebrow="Selected Work"
        title="Projects"
        description="Full-stack web applications, enterprise management systems, and developer tools."
        align="center"
      />

      {/* Filter Toolbar */}
      <div className="surface-card p-5 mb-10 space-y-4">
        <div className="grid md:grid-cols-3 gap-4">
          <div className="relative">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              size={15}
              aria-hidden="true"
            />
            <label htmlFor="project-search" className="sr-only">
              Search projects
            </label>
            <input
              id="project-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, description, or tech..."
              className="w-full h-10 pl-10 pr-4 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter size={15} className="text-muted-foreground shrink-0" aria-hidden="true" />
            <label htmlFor="project-tech-filter" className="sr-only">
              Filter by technology
            </label>
            <select
              id="project-tech-filter"
              value={selectedTech}
              onChange={(e) => setSelectedTech(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="All">All Technologies</option>
              {uniqueTechs
                .filter((t) => t !== "All")
                .map((tech) => (
                  <option key={tech} value={tech}>
                    {tech}
                  </option>
                ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Layers size={15} className="text-muted-foreground shrink-0" aria-hidden="true" />
            <label htmlFor="project-category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="project-category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="All">All Categories</option>
              {uniqueCategories
                .filter((c) => c !== "All")
                .map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/60 text-xs text-muted-foreground">
          <span>
            Showing <strong className="font-mono text-foreground">{filteredProjects.length}</strong>{" "}
            {filteredProjects.length === 1 ? "project" : "projects"}
          </span>
          <div className="flex items-center gap-3">
            <span>Sort:</span>
            <button
              type="button"
              onClick={() => setSortBy("featured")}
              className={`font-medium transition-colors ${sortBy === "featured" ? "text-primary" : "hover:text-foreground"}`}
            >
              Featured
            </button>
            <button
              type="button"
              onClick={() => setSortBy("name")}
              className={`font-medium transition-colors ${sortBy === "name" ? "text-primary" : "hover:text-foreground"}`}
            >
              Name
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      {filteredProjects.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.slice(0, visibleCount).map((project, idx) => {
            const safeLink = sanitizeHref(project.link);
            const safeImage = sanitizeMediaUrl(project.image, false);

            return (
              <ProjectCard
                key={project.id || project.title + idx}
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
                        <BookOpen size={13} aria-hidden="true" />
                        Case Study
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
                        Codebase
                      </a>
                    )}
                  </>
                }
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No matching projects"
          description="Try clearing your search query or selecting a different technology filter."
        />
      )}

      {filteredProjects.length > visibleCount && (
        <div className="text-center mt-12">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 6)}
            className="h-11 px-7 rounded-full border border-border bg-card text-sm font-medium text-foreground hover:border-primary/50 hover:text-primary transition-colors"
          >
            Load More Projects
          </button>
        </div>
      )}
    </Container>
  );
};

export default Projects;
