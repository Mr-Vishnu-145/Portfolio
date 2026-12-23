import { useState } from "react";
import { Award, Calendar, Code2, ExternalLink, Star, Users, Zap } from "lucide-react";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeHref } from "@/lib/validation";
import {
  Badge,
  Container,
  EmptyState,
  InfoCard,
  SectionHeading,
} from "@/components/design-system";

const getCategoryIcon = (category: string) => {
  switch (category.toLowerCase()) {
    case "award":
      return <Award size={18} aria-hidden="true" />;
    case "hackathon":
      return <Zap size={18} aria-hidden="true" />;
    case "contest":
      return <Code2 size={18} aria-hidden="true" />;
    case "contribution":
      return <Star size={18} aria-hidden="true" />;
    default:
      return <Users size={18} aria-hidden="true" />;
  }
};

const Achievements = () => {
  const achievements = usePortfolioStore((state) => state.data.achievements);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = [
    "All",
    ...Array.from(new Set(achievements.map((a) => a.category).filter(Boolean))),
  ];

  const filteredAchievements = achievements.filter(
    (ach) => selectedCategory === "All" || ach.category.toLowerCase() === selectedCategory.toLowerCase()
  );

  return (
    <Container size="narrow" className="py-10">
      <SectionHeading
        eyebrow="Recognition"
        title="Achievements"
        description="Hackathons, coding contests, open-source contributions, and leadership roles."
        align="center"
      />

      {categories.length > 1 && (
        <div className="flex justify-center flex-wrap gap-2 mb-10">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`h-9 px-4 rounded-full text-xs font-medium border transition-colors ${
                selectedCategory === cat
                  ? "bg-primary border-primary text-primary-foreground"
                  : "bg-surface border-border text-muted-foreground hover:border-primary/45 hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {filteredAchievements.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-6">
          {filteredAchievements.map((ach, idx) => {
            const safeLink = sanitizeHref(ach.link);
            return (
              <InfoCard
                key={ach.id || ach.title + idx}
                icon={getCategoryIcon(ach.category)}
                title={ach.title}
                subtitle={ach.organization}
                description={ach.description}
                meta={<Badge variant="accent">{ach.category}</Badge>}
              >
                <div className="flex items-center justify-between gap-4 mt-auto pt-5 border-t border-border/60 text-xs font-mono text-muted-foreground">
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
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No achievements in this category"
          description="Select All to view all recorded achievements."
        />
      )}
    </Container>
  );
};

export default Achievements;
