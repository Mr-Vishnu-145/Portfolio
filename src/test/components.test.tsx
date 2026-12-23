import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import Projects from "@/pages/Projects";
import Skills from "@/pages/Skills";
import Contact from "@/pages/Contact";
import NotFound from "@/pages/NotFound";
import Admin from "@/pages/Admin";
import ProjectDetails from "@/pages/ProjectDetails";

describe("Core UI & route integration checks", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("toggles dark/light theme and opens mobile menu in Navbar", () => {
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    const themeButtons = screen.getAllByRole("button", { name: /switch to (light|dark) theme/i });
    expect(themeButtons.length).toBeGreaterThan(0);
    fireEvent.click(themeButtons[0]);
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    const menuButton = screen.getByRole("button", { name: /open navigation menu/i });
    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
  });

  it("filters projects by search query and shows empty state when unmatched", () => {
    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>
    );

    expect(screen.getByText(/ERP Management System/i)).toBeInTheDocument();

    const search = screen.getByPlaceholderText(/search title, description, or tech/i);
    fireEvent.change(search, { target: { value: "zzzz-no-such-project" } });
    expect(screen.getByText(/no matching projects/i)).toBeInTheDocument();
  });

  it("renders skills without progress bars or fake percentage labels", () => {
    render(
      <MemoryRouter>
        <Skills />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: "Programming Languages" })).toBeInTheDocument();
    expect(screen.queryByText(/mastery/i)).not.toBeInTheDocument();
    expect(screen.queryByText("75%")).not.toBeInTheDocument();
  });

  it("validates contact form inputs client-side before submission", () => {
    render(
      <MemoryRouter>
        <Contact />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /send message/i }));
    expect(screen.getByText(/please enter your name/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter a valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 5 characters/i)).toBeInTheDocument();
  });

  it("renders NotFound with safe internal router link", () => {
    render(
      <MemoryRouter initialEntries={["/non-existent"]}>
        <Routes>
          <Route path="/" element={<div>Home Page</div>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/page not found/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /back to home/i }));
    expect(screen.getByText("Home Page")).toBeInTheDocument();
  });

  it("handles unknown project case study gracefully", () => {
    render(
      <MemoryRouter initialEntries={["/projects/does-not-exist"]}>
        <Routes>
          <Route path="/projects/:id" element={<ProjectDetails />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/case study not found/i)).toBeInTheDocument();
  });

  it("keeps Admin CMS locked when backend authentication is not configured", async () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/admin"]}>
          <Admin />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/admin access/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /unlock panels/i })).toBeDisabled();
  });
});
