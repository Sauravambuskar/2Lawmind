import { Menu, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { GlobalSearch } from "@/components/GlobalSearch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import aiBotIcon from "@/assets/ai-bot.png";

export function AppHeader({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="h-14 border-b border-border bg-card flex items-center justify-between px-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onToggleSidebar}>
          <Menu className="w-5 h-5" />
        </Button>
        <GlobalSearch />
        <Tooltip>
          <TooltipTrigger asChild>
            <button className="group flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 hover:border-primary/40 hover:from-primary/20 hover:to-accent/20 transition-all duration-300 cursor-default">
              <img
                src={aiBotIcon}
                alt="AI Assistant"
                className="w-7 h-7 object-contain animate-[bounce_2s_ease-in-out_infinite] group-hover:animate-[spin_1.5s_linear_infinite]"
              />
              <span className="text-xs font-medium text-primary hidden sm:inline">Ask AI</span>
            </button>
          </TooltipTrigger>
          <TooltipContent>
            <p>AI Assistant — Coming Soon</p>
          </TooltipContent>
        </Tooltip>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground hidden sm:block">{user?.email}</span>
        <Button variant="ghost" size="icon" onClick={() => navigate("/profile")} title="Profile">
          <User className="w-5 h-5 text-muted-foreground" />
        </Button>
        <ThemeToggle />
        <Button variant="ghost" size="icon" onClick={signOut} title="Sign out">
          <LogOut className="w-5 h-5 text-muted-foreground" />
        </Button>
      </div>
    </header>
  );
}
