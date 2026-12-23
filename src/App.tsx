import { lazy, Suspense, useEffect } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "./components/Layout";
import Index from "./pages/Index";
import { LoadingIndicator } from "./components/design-system";
import { usePortfolioStore } from "@/store/usePortfolioStore";

// Route-level code splitting keeps the initial homepage bundle lean
const About = lazy(() => import("./pages/About"));
const Skills = lazy(() => import("./pages/Skills"));
const Projects = lazy(() => import("./pages/Projects"));
const ProjectDetails = lazy(() => import("./pages/ProjectDetails"));
const Certifications = lazy(() => import("./pages/Certifications"));
const Experience = lazy(() => import("./pages/Experience"));
const Education = lazy(() => import("./pages/Education"));
const Achievements = lazy(() => import("./pages/Achievements"));
const Resume = lazy(() => import("./pages/Resume"));
const Contact = lazy(() => import("./pages/Contact"));
const Admin = lazy(() => import("./pages/Admin"));
const EditProject = lazy(() => import("./pages/EditProject"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Synchronously apply theme class on load to prevent flash of wrong theme
if (typeof window !== "undefined") {
  const saved = localStorage.getItem("theme");
  const isDark = saved ? saved === "dark" : true;
  document.documentElement.classList.toggle("dark", isDark);
}

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <LoadingIndicator label="Loading view" />
  </div>
);

const App = () => {
  useEffect(() => {
    // Non-blocking initial load from backend API (when configured)
    usePortfolioStore.getState().loadFromDb();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        usePortfolioStore.getState().loadFromDb();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <HashRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/admin" element={<Admin />} />
                <Route path="/admin/edit-project/:id" element={<EditProject />} />

                <Route path="/" element={<Index />} />
                <Route path="/about" element={<Layout><About /></Layout>} />
                <Route path="/skills" element={<Layout><Skills /></Layout>} />
                <Route path="/projects" element={<Layout><Projects /></Layout>} />
                <Route path="/projects/:id" element={<Layout><ProjectDetails /></Layout>} />
                <Route path="/certifications" element={<Layout><Certifications /></Layout>} />
                <Route path="/experience" element={<Layout><Experience /></Layout>} />
                <Route path="/education" element={<Layout><Education /></Layout>} />
                <Route path="/achievements" element={<Layout><Achievements /></Layout>} />
                <Route path="/resume" element={<Layout><Resume /></Layout>} />
                <Route path="/contact" element={<Layout><Contact /></Layout>} />

                <Route path="*" element={<Layout><NotFound /></Layout>} />
              </Routes>
            </Suspense>
          </HashRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
};

export default App;
