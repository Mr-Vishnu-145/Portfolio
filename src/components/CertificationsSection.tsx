import { useEffect, useState } from "react";
import { ArrowRight, Award, Download, ExternalLink, X } from "lucide-react";
import { Link } from "react-router-dom";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { sanitizeMediaUrl } from "@/lib/validation";
import { Badge, Container, IconButton, InfoCard, Reveal, SectionHeading, StaggerGrid, StaggerItem } from "@/components/design-system";

const CertificationsSection = () => {
  const certs = usePortfolioStore((state) => state.data.certifications);
  const [activePreview, setActivePreview] = useState<{ name: string; url: string } | null>(null);

  useEffect(() => {
    if (!activePreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePreview(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePreview]);

  return (
    <section id="certifications" className="section-shell bg-surface/40">
      <Container>
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
            <SectionHeading
              eyebrow="07 / Credentials"
              title="Certifications"
              description="Verified industry coursework and technical certifications."
              className="mb-0"
            />
            {certs.length > 0 && (
              <Link
                to="/certifications"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:gap-3 transition-all shrink-0"
              >
                View all {certs.length} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </Reveal>

        <StaggerGrid className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {certs.map((cert, i) => {
            const safeUrl = sanitizeMediaUrl(cert.verifyUrl, true);
            return (
              <StaggerItem key={cert.id || cert.name + i}>
                <InfoCard
                  icon={<Award size={17} aria-hidden="true" />}
                  title={cert.name}
                  subtitle={cert.org}
                  meta={
                    cert.issueDate ? (
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {cert.issueDate}
                      </span>
                    ) : undefined
                  }
                  className="p-5"
                >
                  {cert.category && (
                    <div className="mt-3">
                      <Badge variant="subtle" className="text-[10px] uppercase tracking-wider">
                        {cert.category}
                      </Badge>
                    </div>
                  )}

                  {safeUrl && (
                    <div className="mt-auto pt-4 border-t border-border/60 flex justify-end">
                      <a
                        href={safeUrl}
                        target={safeUrl.startsWith("data:") ? "_self" : "_blank"}
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (safeUrl.startsWith("data:")) {
                            e.preventDefault();
                            setActivePreview({ name: cert.name, url: safeUrl });
                          }
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline mt-3"
                      >
                        Verify <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </InfoCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </Container>

      {activePreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-preview-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePreview(null)}
        >
          <div
            className="bg-card border border-border w-full max-w-4xl rounded-2xl overflow-hidden flex flex-col shadow-2xl max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border flex justify-between items-center gap-4 shrink-0">
              <h3 id="cert-preview-title" className="font-display font-semibold text-foreground text-base truncate">
                {activePreview.name}
              </h3>
              <IconButton label="Close certificate preview" size="sm" variant="ghost" onClick={() => setActivePreview(null)}>
                <X size={18} />
              </IconButton>
            </div>

            <div className="relative w-full bg-surface flex justify-center items-center p-4 flex-1 overflow-auto min-h-[280px]">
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
    </section>
  );
};

export default CertificationsSection;
