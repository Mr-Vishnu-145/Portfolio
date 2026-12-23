import { useEffect, useState } from "react";
import { Award, Download, ExternalLink, Grid, List, Search, X } from "lucide-react";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeMediaUrl } from "@/lib/validation";
import {
  Badge,
  Container,
  EmptyState,
  IconButton,
  InfoCard,
  SectionHeading,
} from "@/components/design-system";

const Certifications = () => {
  const certs = usePortfolioStore((state) => state.data.certifications);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "timeline">("grid");
  const [activePreview, setActivePreview] = useState<{ name: string; url: string } | null>(null);

  useEffect(() => {
    if (!activePreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePreview(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePreview]);

  const allCategories = Array.from(
    new Set(["All", ...certs.map((c) => c.category).filter(Boolean) as string[]])
  );

  const q = searchQuery.toLowerCase();
  const filteredCerts = certs.filter((cert) => {
    const matchesSearch =
      !q ||
      cert.name.toLowerCase().includes(q) ||
      cert.org.toLowerCase().includes(q) ||
      (cert.credentialId && cert.credentialId.toLowerCase().includes(q));
    const matchesCategory = selectedCategory === "All" || cert.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <Container className="py-10">
      <SectionHeading
        eyebrow="Credentials"
        title="Certifications"
        description="Industry courses, cloud foundations, and verified technical credentials."
        align="center"
      />

      {/* Toolbar */}
      <div className="surface-card p-4 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-xs">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            size={15}
            aria-hidden="true"
          />
          <label htmlFor="cert-search" className="sr-only">
            Search certifications
          </label>
          <input
            id="cert-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search credentials or issuers..."
            className="w-full h-10 pl-10 pr-4 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {allCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`h-8 px-3 rounded-full text-xs font-medium border transition-colors ${
                  selectedCategory === cat
                    ? "bg-primary border-primary text-primary-foreground"
                    : "bg-surface border-border text-muted-foreground hover:border-primary/45 hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-border hidden sm:block" />

          <div className="flex rounded-full border border-border p-0.5 bg-surface">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`p-1.5 rounded-full transition-colors ${
                viewMode === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              <Grid size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              aria-label="Timeline view"
              aria-pressed={viewMode === "timeline"}
              className={`p-1.5 rounded-full transition-colors ${
                viewMode === "timeline" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              <List size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {filteredCerts.length === 0 ? (
        <EmptyState
          title="No credentials found"
          description="Try clearing your search or selecting a different category."
        />
      ) : viewMode === "grid" ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCerts.map((cert, idx) => {
            const safeVerify = sanitizeMediaUrl(cert.verifyUrl, true);
            const safeDownload = sanitizeMediaUrl(cert.downloadUrl, true);
            const downloadHref = safeVerify?.startsWith("data:")
              ? safeVerify
              : safeDownload && safeDownload !== "#"
                ? safeDownload
                : undefined;

            return (
              <InfoCard
                key={cert.id || cert.name + idx}
                icon={<Award size={18} aria-hidden="true" />}
                title={cert.name}
                subtitle={cert.org}
                meta={
                  cert.issueDate ? (
                    <Badge variant="mono" className="text-[10px]">
                      {cert.issueDate}
                    </Badge>
                  ) : undefined
                }
              >
                <div className="mt-3 space-y-3">
                  {cert.category && (
                    <Badge variant="accent" className="text-[10px] uppercase tracking-wider">
                      {cert.category}
                    </Badge>
                  )}
                  {cert.credentialId && (
                    <p className="text-[11px] font-mono text-muted-foreground">
                      ID: <span className="text-foreground">{cert.credentialId}</span>
                    </p>
                  )}
                  {cert.skillsLearned && cert.skillsLearned.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {cert.skillsLearned.map((skill) => (
                        <Badge key={skill} variant="subtle" className="text-[10px] font-normal">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-auto pt-5 border-t border-border/60">
                  {safeVerify ? (
                    <a
                      href={safeVerify}
                      target={safeVerify.startsWith("data:") ? "_self" : "_blank"}
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (safeVerify.startsWith("data:")) {
                          e.preventDefault();
                          setActivePreview({ name: cert.name, url: safeVerify });
                        }
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full bg-accent text-accent-foreground text-xs font-medium hover:opacity-90"
                    >
                      <ExternalLink size={12} aria-hidden="true" />
                      View Credential
                    </a>
                  ) : (
                    <span className="flex-1 inline-flex items-center justify-center h-9 px-3 rounded-full border border-border text-xs text-muted-foreground">
                      No file attached
                    </span>
                  )}

                  {downloadHref && (
                    <a
                      href={downloadHref}
                      download={
                        safeVerify?.startsWith("data:")
                          ? `${cert.name.replace(/\s+/g, "_")}_Certificate.${safeVerify.startsWith("data:application/pdf") ? "pdf" : "jpg"}`
                          : undefined
                      }
                      aria-label={`Download ${cert.name}`}
                      className="h-9 w-9 rounded-full border border-border bg-surface text-muted-foreground hover:text-primary hover:border-primary/45 inline-flex items-center justify-center transition-colors"
                    >
                      <Download size={13} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </InfoCard>
            );
          })}
        </div>
      ) : (
        <div className="relative border-l border-border pl-7 space-y-6 ml-3 max-w-3xl">
          {filteredCerts.map((cert, idx) => {
            const safeVerify = sanitizeMediaUrl(cert.verifyUrl, true);
            return (
              <article key={cert.id || cert.name + idx} className="relative surface-card p-5 space-y-3">
                <span
                  aria-hidden="true"
                  className="absolute -left-[35px] top-6 w-3.5 h-3.5 rounded-full bg-background border-2 border-primary"
                />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-semibold text-foreground text-base">{cert.name}</h2>
                    <p className="text-xs text-muted-foreground font-mono">{cert.org}</p>
                  </div>
                  {cert.issueDate && <Badge variant="mono">{cert.issueDate}</Badge>}
                </div>
                {cert.credentialId && (
                  <p className="text-xs font-mono text-muted-foreground">
                    Credential ID: <span className="text-foreground">{cert.credentialId}</span>
                  </p>
                )}
                {safeVerify && (
                  <div className="pt-2">
                    <a
                      href={safeVerify}
                      target={safeVerify.startsWith("data:") ? "_self" : "_blank"}
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (safeVerify.startsWith("data:")) {
                          e.preventDefault();
                          setActivePreview({ name: cert.name, url: safeVerify });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                    >
                      <ExternalLink size={12} aria-hidden="true" />
                      View Credential
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Accessible Document Preview Modal */}
      {activePreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="certs-modal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePreview(null)}
        >
          <div
            className="bg-card border border-border w-full max-w-4xl rounded-2xl overflow-hidden flex flex-col shadow-2xl max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border flex justify-between items-center gap-4 shrink-0">
              <h3 id="certs-modal-title" className="font-display font-semibold text-foreground text-base truncate">
                {activePreview.name}
              </h3>
              <IconButton label="Close certificate preview" size="sm" variant="ghost" onClick={() => setActivePreview(null)}>
                <X size={18} />
              </IconButton>
            </div>
            <div className="relative w-full bg-surface flex justify-center items-center p-4 flex-1 overflow-auto min-h-[300px]">
              {activePreview.url.startsWith("data:application/pdf") ? (
                <iframe
                  src={activePreview.url}
                  title={`${activePreview.name} PDF preview`}
                  className="w-full h-[65vh] rounded-lg border border-border bg-white"
                />
              ) : activePreview.url.startsWith("data:image/") ? (
                <img
                  src={activePreview.url}
                  alt={activePreview.name}
                  className="max-w-full max-h-[65vh] object-contain rounded-lg"
                />
              ) : (
                <p className="text-muted-foreground text-sm font-mono">Unable to render preview.</p>
              )}
            </div>
            <div className="p-4 border-t border-border shrink-0 flex justify-end gap-2">
              <a
                href={activePreview.url}
                download={`${activePreview.name.replace(/\s+/g, "_")}_Certificate.${activePreview.url.startsWith("data:application/pdf") ? "pdf" : "jpg"}`}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
              >
                <Download size={13} aria-hidden="true" /> Download
              </a>
              <button
                type="button"
                onClick={() => setActivePreview(null)}
                className="h-9 px-4 rounded-full border border-border text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </Container>
  );
};

export default Certifications;
