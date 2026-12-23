import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/design-system";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <Container size="narrow" className="py-28 text-center flex flex-col items-center">
      <p className="text-eyebrow text-primary mb-4">Error 404</p>
      <h1 className="text-display text-foreground mb-4">Page not found</h1>
      <p className="text-body-lg text-muted-foreground max-w-md mb-8">
        The route you requested doesn&apos;t exist or may have been moved.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Home
      </Link>
    </Container>
  );
};

export default NotFound;
