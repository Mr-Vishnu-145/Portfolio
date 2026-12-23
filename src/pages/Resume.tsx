import { useState } from "react";
import { Check, Clipboard, Download, Printer, Share2 } from "lucide-react";
import { toast } from "sonner";
import { usePortfolioStore } from "@/store/usePortfolioStore";
import { Container, IconButton, SectionHeading } from "@/components/design-system";

const Resume = () => {
  const resume = usePortfolioStore((state) => state.data.resume);
  const hero = usePortfolioStore((state) => state.data.hero);
  const [viewMode, setViewMode] = useState<"preview" | "ats">("preview");
  const [copied, setCopied] = useState(false);

  const handleDownload = async () => {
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
      toast.success("Resume downloaded successfully!");
    } catch {
      const fallback = document.createElement("a");
      fallback.href = `${import.meta.env.BASE_URL}resume.pdf`;
      fallback.setAttribute("download", "Vishnu_Resume.pdf");
      fallback.click();
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: `${hero.name} ${hero.lastName} — Resume`,
          text: `Resume of ${hero.name} ${hero.lastName}`,
          url: window.location.href,
        })
        .catch(() => undefined);
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    }
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(resume.atsContent);
    setCopied(true);
    toast.success("ATS resume text copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Container size="narrow" className="py-10">
      <SectionHeading
        eyebrow="Curriculum Vitae"
        title="Resume"
        description="Preview the official PDF document, download it, or copy the ATS-friendly plain-text summary."
        align="center"
      />

      <div className="surface-card p-4 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex rounded-full border border-border p-1 bg-surface self-stretch sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("preview")}
            className={`flex-1 sm:flex-initial h-8 px-4 rounded-full text-xs font-medium transition-colors ${
              viewMode === "preview"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            PDF Preview
          </button>
          <button
            type="button"
            onClick={() => setViewMode("ats")}
            className={`flex-1 sm:flex-initial h-8 px-4 rounded-full text-xs font-medium transition-colors ${
              viewMode === "ats"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            ATS Plain Text
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-9 px-5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
          >
            <Download size={13} aria-hidden="true" />
            Download PDF
          </button>
          <IconButton label="Print resume" size="sm" variant="surface" onClick={() => window.print()}>
            <Printer size={15} />
          </IconButton>
          <IconButton label="Share resume link" size="sm" variant="surface" onClick={handleShare}>
            <Share2 size={15} />
          </IconButton>
        </div>
      </div>

      {viewMode === "preview" ? (
        <div className="surface-card overflow-hidden aspect-[1/1.38] w-full flex flex-col">
          <div className="bg-surface px-4 py-2.5 border-b border-border flex justify-between items-center text-[11px] text-muted-foreground font-mono">
            <span>resume.pdf</span>
            <span>Embedded PDF Viewer</span>
          </div>
          <iframe
            src={`${import.meta.env.BASE_URL}resume.pdf#toolbar=0`}
            className="w-full flex-1 border-none bg-white"
            title="Resume PDF preview"
          />
        </div>
      ) : (
        <div className="surface-card p-6 md:p-8 relative">
          <IconButton
            label="Copy ATS resume text"
            size="sm"
            variant="surface"
            onClick={handleCopyToClipboard}
            className="absolute top-5 right-5"
          >
            {copied ? <Check size={14} className="text-primary" /> : <Clipboard size={14} />}
          </IconButton>
          <p className="text-eyebrow text-primary mb-1">ATS Reader Friendly</p>
          <h2 className="text-xl font-display font-semibold text-foreground mb-5">
            Plain-Text Summary
          </h2>
          <pre className="p-5 rounded-xl bg-surface border border-border text-xs text-muted-foreground font-mono leading-relaxed whitespace-pre-wrap max-h-[620px] overflow-y-auto">
            {resume.atsContent}
          </pre>
        </div>
      )}
    </Container>
  );
};

export default Resume;
