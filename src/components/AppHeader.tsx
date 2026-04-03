import { Menu, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";

export function AppHeader({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="h-14 border-b border-border bg-card flex items-center justify-between px-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onToggleSidebar}>
          <Menu className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2 bg-primary/10 rounded-full px-4 py-1.5 cursor-pointer hover:bg-primary/20 transition-colors">
          <div className="w-5 h-5 rounded-full bg-primary/30" />
          <span className="text-sm font-medium text-primary">Ask AI</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground hidden sm:block">{user?.email}</span>
        <Button variant="ghost" size="icon" onClick={() => navigate("/profile")} title="Profile">
          <User className="w-5 h-5 text-muted-foreground" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => navigate("/profile")} title="Settings">
          <Settings className="w-5 h-5 text-muted-foreground" />
        </Button>
        <Button variant="ghost" size="icon" onClick={signOut} title="Sign out">
          <LogOut className="w-5 h-5 text-muted-foreground" />
        </Button>
      </div>
    </header>
  );
}
