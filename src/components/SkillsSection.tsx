import { ArrowRight, Code2, Cpu, Database, Settings, Terminal } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { Container, Reveal, SectionHeading, SkillCard, StaggerGrid, StaggerItem } from "@/components/design-system";

const getCategoryIcon = (title: string) => {
  const t = title.toLowerCase();
  if (t.includes("language")) return <Terminal size={17} aria-hidden="true" />;
  if (t.includes("front")) return <Code2 size={17} aria-hidden="true" />;
  if (t.includes("back") || t.includes("db") || t.includes("database"))
    return <Database size={17} aria-hidden="true" />;
  if (t.includes("tool") || t.includes("devops")) return <Settings size={17} aria-hidden="true" />;
  return <Cpu size={17} aria-hidden="true" />;
};

const SkillsSection = () => {
  const categories = usePortfolioStore((state) => state.data.skills);

  return (
    <section id="skills" className="section-shell bg-surface/40">
      <Container>
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
            <SectionHeading
              eyebrow="03 / Capabilities"
              title="Technical Stack"
              description="Core languages, frameworks, databases, and developer tooling used across projects."
              className="mb-0"
            />
            <Link
              to="/skills"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:gap-3 transition-all shrink-0"
            >
              Explore full stack <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        <StaggerGrid className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <StaggerItem key={cat.title}>
              <SkillCard
                title={cat.title}
                icon={getCategoryIcon(cat.title)}
                skills={cat.skills}
              />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </Container>
    </section>
  );
};

export default SkillsSection;
