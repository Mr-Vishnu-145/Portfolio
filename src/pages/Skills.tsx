import { useState } from "react";
import { Code2, Cpu, Database, Search, Settings, Terminal } from "lucide-react";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import {
  Badge,
  Container,
  EmptyState,
  SectionHeading,
  SkillCard,
} from "@/components/design-system";

const getCategoryIcon = (title: string) => {
  const t = title.toLowerCase();
  if (t.includes("language")) return <Terminal size={17} aria-hidden="true" />;
  if (t.includes("front")) return <Code2 size={17} aria-hidden="true" />;
  if (t.includes("back") || t.includes("db") || t.includes("database"))
    return <Database size={17} aria-hidden="true" />;
  if (t.includes("tool") || t.includes("devops")) return <Settings size={17} aria-hidden="true" />;
  return <Cpu size={17} aria-hidden="true" />;
};

const Skills = () => {
  const categories = usePortfolioStore((state) => state.data.skills);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filterCategories = ["All", ...categories.map((c) => c.title)];
  const q = searchQuery.toLowerCase();

  const filteredCategories = categories
    .filter((cat) => selectedCategory === "All" || cat.title === selectedCategory)
    .map((cat) => {
      const matchingSkills = cat.skills.filter((skill) => {
        if (!q) return true;
        const itemDesc =
          cat.skillItems?.find((item) => item.name === skill)?.description?.toLowerCase() || "";
        return (
          skill.toLowerCase().includes(q) ||
          cat.title.toLowerCase().includes(q) ||
          itemDesc.includes(q)
        );
      });
      return { ...cat, skills: matchingSkills };
    })
    .filter((cat) => cat.skills.length > 0);

  return (
    <Container className="py-10">
      <SectionHeading
        eyebrow="Capabilities"
        title="Technical Skills"
        description="Grouped cleanly by engineering domain — no arbitrary progress bars or fabricated percentages."
        align="center"
      />

      {/* Search & Category Filter */}
      <div className="surface-card p-5 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            size={15}
            aria-hidden="true"
          />
          <label htmlFor="skills-search" className="sr-only">
            Search skills
          </label>
          <input
            id="skills-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter languages, frameworks, tools..."
            className="w-full h-10 pl-10 pr-4 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {filterCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`h-9 px-3.5 rounded-full text-xs font-medium border transition-colors ${
                selectedCategory === cat
                  ? "bg-primary border-primary text-primary-foreground"
                  : "bg-surface border-border text-muted-foreground hover:border-primary/45 hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Category Cards */}
      {filteredCategories.length > 0 ? (
        <div className="space-y-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-2 gap-6">
            {filteredCategories.map((cat) => (
              <SkillCard
                key={cat.title}
                title={cat.title}
                icon={getCategoryIcon(cat.title)}
                skills={cat.skills}
              />
            ))}
          </div>

          {/* Detailed Skill Context when skillItems exist */}
          {filteredCategories.some((c) => c.skillItems && c.skillItems.length > 0) && (
            <div className="pt-8 border-t border-border">
              <h2 className="text-xl font-display font-semibold text-foreground mb-6">
                Applied Context
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredCategories.flatMap((cat) =>
                  (cat.skillItems || [])
                    .filter((item) => cat.skills.includes(item.name))
                    .map((item) => (
                      <div key={`${cat.title}-${item.name}`} className="surface-card p-5 flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display font-semibold text-foreground text-base">
                              {item.name}
                            </h3>
                            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground mt-0.5">
                              {cat.title}
                            </p>
                          </div>
                          {item.level && (
                            <Badge variant="accent" className="text-[10px]">
                              {item.level}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {item.description}
                        </p>
                        {item.usedInProjects.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-auto pt-3 border-t border-border/60">
                            {item.usedInProjects.map((proj) => (
                              <Badge key={proj} variant="mono">
                                {proj}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <EmptyState
          title="No matching skills"
          description="Try clearing your search term or selecting All categories."
        />
      )}
    </Container>
  );
};

export default Skills;
