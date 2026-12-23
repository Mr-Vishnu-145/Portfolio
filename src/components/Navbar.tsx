import React, { useState, useEffect, useRef } from "react";
import { Menu, X, Sun, Moon, Download, ChevronDown, ArrowUpRight } from "lucide-react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { getSectionVisibility } from "@/lib/portfolioData";
import { Container, IconButton } from "@/components/design-system";

const primaryLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Skills", href: "/skills" },
  { label: "Certifications", href: "/certifications" },
];

const secondaryLinks = [
  { label: "Experience", href: "/experience" },
  { label: "Education", href: "/education" },
  { label: "Achievements", href: "/achievements" },
  { label: "Resume", href: "/resume" },
];

const Navbar = () => {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLLIElement>(null);

  const storeData = usePortfolioStore((state) => state.data);
  const visibility = getSectionVisibility(storeData);

  const filteredPrimary = primaryLinks.filter((link) => {
    if (link.href === "/") return true;
    if (link.href === "/about") return visibility.about;
    if (link.href === "/skills") return visibility.skills;
    if (link.href === "/projects") return visibility.projects;
    if (link.href === "/certifications") return visibility.certifications;
    return true;
  });

  const filteredSecondary = secondaryLinks.filter((link) => {
    if (link.href === "/experience") return visibility.experience;
    if (link.href === "/education") return visibility.education;
    if (link.href === "/achievements") return visibility.achievements;
    if (link.href === "/resume") return visibility.resume;
    return true;
  });

  const hasSecondary = filteredSecondary.length > 0;
  const isSecondaryActive = filteredSecondary.some((l) => location.pathname.startsWith(l.href));

  const [dark, setDark] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("theme");
      return saved ? saved === "dark" : true;
    }
    return true;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleDownloadResume = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}resume.pdf`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Vishnu_Resume.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      const fallbackLink = document.createElement("a");
      fallbackLink.href = `${import.meta.env.BASE_URL}resume.pdf`;
      fallbackLink.setAttribute("download", "Vishnu_Resume.pdf");
      fallbackLink.click();
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-background/80 backdrop-blur-xl border-b border-border/80 py-3"
          : "bg-transparent py-5"
      }`}
    >
      <Container>
        <nav aria-label="Primary navigation" className="flex items-center justify-between gap-4">
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
          >
            <img
              src={`${import.meta.env.BASE_URL}favicon.ico`}
              alt=""
              aria-hidden="true"
              className="w-8 h-8 rounded-lg object-contain border border-border/60 bg-card/70"
            />
            <span className="font-display font-semibold text-sm tracking-tight text-foreground group-hover:text-primary transition-colors">
              {storeData.hero.name}
              <span className="text-muted-foreground font-normal"> {storeData.hero.lastName}</span>
            </span>
          </Link>

          {/* Desktop Links */}
          <ul className="hidden lg:flex items-center gap-1 rounded-full border border-border/60 bg-card/50 backdrop-blur-md px-2 py-1.5">
            {filteredPrimary.map((link) => (
              <li key={link.href}>
                <NavLink
                  to={link.href}
                  end={link.href === "/"}
                  className={({ isActive }) =>
                    `px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 inline-block ${
                      isActive
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}

            {hasSecondary && (
              <li className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  aria-expanded={dropdownOpen}
                  aria-haspopup="menu"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
                    dropdownOpen || isSecondaryActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  More
                  <ChevronDown
                    size={13}
                    aria-hidden="true"
                    className={`transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {dropdownOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-3 w-48 rounded-xl border border-border bg-popover/95 backdrop-blur-xl shadow-lg p-1.5 animate-fade-in z-50"
                  >
                    {filteredSecondary.map((link) => (
                      <NavLink
                        key={link.href}
                        to={link.href}
                        role="menuitem"
                        onClick={() => setDropdownOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                            isActive
                              ? "bg-accent text-accent-foreground"
                              : "text-muted-foreground hover:bg-surface hover:text-foreground"
                          }`
                        }
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight size={12} aria-hidden="true" className="opacity-50" />
                      </NavLink>
                    ))}
                  </div>
                )}
              </li>
            )}
          </ul>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2.5">
            <IconButton
              label={dark ? "Switch to light theme" : "Switch to dark theme"}
              size="sm"
              variant="surface"
              onClick={() => setDark((prev) => !prev)}
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </IconButton>

            {visibility.resume && (
              <Link
                to="/resume"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-border bg-card/70 text-foreground font-medium text-xs hover:border-primary/50 hover:text-primary transition-colors"
              >
                <Download size={13} aria-hidden="true" />
                Resume
              </Link>
            )}

            {visibility.contact && (
              <Link
                to="/contact"
                className="inline-flex items-center h-8 px-4 rounded-full bg-primary text-primary-foreground font-semibold text-xs hover:opacity-90 transition-opacity shadow-glow"
              >
                Contact
              </Link>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="lg:hidden flex items-center gap-2">
            <IconButton
              label={dark ? "Switch to light theme" : "Switch to dark theme"}
              size="sm"
              variant="surface"
              onClick={() => setDark((prev) => !prev)}
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </IconButton>
            <IconButton
              label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              size="sm"
              variant="surface"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={17} /> : <Menu size={17} />}
            </IconButton>
          </div>
        </nav>
      </Container>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="lg:hidden border-t border-border bg-background/95 backdrop-blur-xl mt-3 animate-fade-in"
        >
          <Container className="py-5">
            <ul className="flex flex-col gap-1">
              {[...filteredPrimary, ...filteredSecondary].map((link) => (
                <li key={link.href}>
                  <NavLink
                    to={link.href}
                    end={link.href === "/"}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:bg-surface hover:text-foreground"
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className="mt-4 pt-4 border-t border-border flex items-center gap-3">
              {visibility.resume && (
                <a
                  href={`${import.meta.env.BASE_URL}resume.pdf`}
                  download="Vishnu_Resume.pdf"
                  onClick={(e) => {
                    setMobileOpen(false);
                    handleDownloadResume(e);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 rounded-full border border-border bg-card text-foreground font-medium text-xs"
                >
                  <Download size={13} aria-hidden="true" />
                  Resume PDF
                </a>
              )}
              {visibility.contact && (
                <Link
                  to="/contact"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 inline-flex items-center justify-center h-10 rounded-full bg-primary text-primary-foreground font-semibold text-xs"
                >
                  Contact
                </Link>
              )}
            </div>
          </Container>
        </div>
      )}
    </header>
  );
};

export default Navbar;
