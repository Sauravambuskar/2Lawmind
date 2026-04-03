import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import gavelImg from "@/assets/gavel-loader.png";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <img src={gavelImg} alt="Loading" className="w-36 h-36 object-contain animate-bounce" />
          <p className="text-muted-foreground text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
