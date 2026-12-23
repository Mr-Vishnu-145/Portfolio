import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import AboutSection from "@/components/AboutSection";
import SkillsSection from "@/components/SkillsSection";
import ProjectsSection from "@/components/ProjectsSection";
import ExperienceSection from "@/components/ExperienceSection";
import EducationSection from "@/components/EducationSection";
import AchievementsSection from "@/components/AchievementsSection";
import CertificationsSection from "@/components/CertificationsSection";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import { SectionDivider } from "@/components/design-system";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { getSectionVisibility } from "@/lib/portfolioData";

const Index = () => {
  const data = usePortfolioStore((state) => state.data);
  const visibility = getSectionVisibility(data);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main>
        <HeroSection />
        {visibility.about && (
          <>
            <SectionDivider />
            <AboutSection />
          </>
        )}
        {visibility.projects && (
          <>
            <SectionDivider />
            <ProjectsSection />
          </>
        )}
        {visibility.skills && (
          <>
            <SectionDivider />
            <SkillsSection />
          </>
        )}
        {visibility.experience && (
          <>
            <SectionDivider />
            <ExperienceSection />
          </>
        )}
        {visibility.education && (
          <>
            <SectionDivider />
            <EducationSection />
          </>
        )}
        {visibility.achievements && (
          <>
            <SectionDivider />
            <AchievementsSection />
          </>
        )}
        {visibility.certifications && (
          <>
            <SectionDivider />
            <CertificationsSection />
          </>
        )}
        {visibility.contact && (
          <>
            <SectionDivider />
            <ContactSection />
          </>
        )}
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
};

export default Index;
