import { Home } from "lucide-react";
import { Link } from "react-router-dom";

interface PageHeaderProps {
  title: string;
  breadcrumbs: { label: string; path?: string }[];
}

export function PageHeader({ title, breadcrumbs }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6 bg-card rounded-lg px-6 py-4 border border-border">
      <h1 className="text-lg font-semibold text-foreground">{title}</h1>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-primary">
          <Home className="w-4 h-4" />
        </Link>
        {breadcrumbs.map((crumb, i) => (
          <span key={i} className="flex items-center gap-2">
            <span>/</span>
            {crumb.path ? (
              <Link to={crumb.path} className="hover:text-primary">{crumb.label}</Link>
            ) : (
              <span>{crumb.label}</span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
