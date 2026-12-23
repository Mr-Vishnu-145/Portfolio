import React, { useState, useEffect } from "react";
import { useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "./Navbar";
import Footer from "./Footer";
import BackToTop from "./BackToTop";
import { Container } from "@/components/design-system";
import { pageTransitionVariants } from "@/lib/motion";

const Breadcrumbs = () => {
  const location = useLocation();
  const pathnames = (location?.pathname || "").split("/").filter(Boolean);
  if (pathnames.length === 0) return null;

  return (
    <Container className="pt-28 pb-2">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground flex items-center gap-1.5 font-mono">
        <Link to="/" className="hover:text-primary transition-colors">
          Home
        </Link>
        {pathnames.map((value, index) => {
          const to = `/${pathnames.slice(0, index + 1).join("/")}`;
          const isLast = index === pathnames.length - 1;
          const formatted = value
            .replace(/-/g, " ")
            .split(" ")
            .map((w) => (w.toLowerCase() === "erp" ? "ERP" : w.charAt(0).toUpperCase() + w.slice(1)))
            .join(" ");

          return (
            <span key={to} className="flex items-center gap-1.5">
              <span className="text-border" aria-hidden="true">/</span>
              {isLast ? (
                <span className="text-foreground font-medium" aria-current="page">
                  {formatted}
                </span>
              ) : (
                <Link to={to} className="hover:text-primary transition-colors">
                  {formatted}
                </Link>
              )}
            </span>
          );
        })}
      </nav>
    </Container>
  );
};

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(totalHeight > 0 ? Math.min(100, (window.scrollY / totalHeight) * 100) : 0);
    };

    setScrollProgress(0);
    window.scrollTo(0, 0);

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background flex flex-col relative">
      {/* Subtle reading progress hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 h-[2px] bg-primary z-[60] transition-[width] duration-100 ease-out"
        style={{ width: `${scrollProgress}%` }}
      />

      <Navbar />

      <div className="flex-1 flex flex-col">
        <Breadcrumbs />
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial="initial"
            animate="animate"
            exit="exit"
            variants={pageTransitionVariants}
            className="flex-1 flex flex-col pb-20"
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>

      <Footer />
      <BackToTop />
    </div>
  );
};

export default Layout;
