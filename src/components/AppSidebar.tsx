import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { IconImg } from "@/components/IconImg";
import advocateIcon from "@/assets/icons/advocate.png";

const navSections = [
  {
    title: "Home",
    items: [
      { label: "Dashboard", iconName: "dashboard", path: "/" },
      {
        label: "Staff Management", iconName: "users", path: "/staff",
        children: [{ label: "Users", path: "/staff/users" }],
      },
    ],
  },
  {
    title: "Business Management",
    items: [
      { label: "Client", iconName: "client", path: "/clients" },
      { label: "Advocate", iconName: "advocate", path: "/advocates" },
      { label: "Advice", iconName: "advice", path: "/advice" },
      { label: "Cases", iconName: "cases", path: "/cases" },
      { label: "Hearing", iconName: "hearing", path: "/hearings" },
      { label: "Evidence", iconName: "evidence", path: "/evidence" },
      { label: "Invoice", iconName: "invoice", path: "/invoices" },
      { label: "Document", iconName: "document", path: "/documents" },
      { label: "Expense", iconName: "expense", path: "/expenses" },
      { label: "Contacts", iconName: "contacts", path: "/contacts" },
      { label: "Notes", iconName: "notes", path: "/notes" },
    ],
  },
  {
    title: "System Setup",
    items: [
      {
        label: "Master", iconName: "settings", path: "/setup",
        children: [
          { label: "Matter", path: "/setup/matters" },
          { label: "Tag", path: "/setup/tags" },
          { label: "Expense Type", path: "/setup/expense-types" },
        ],
      },
      { label: "Reports", iconName: "reports", path: "/setup/reports" },
      { label: "Profile", iconName: "profile", path: "/profile" },
    ],
  },
];

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  isMobile?: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function AppSidebar({ collapsed, onToggle, isMobile, mobileOpen, onMobileClose }: AppSidebarProps) {
  const location = useLocation();
  const [expandedItems, setExpandedItems] = useState<string[]>(["Staff Management", "Master"]);

  const toggleExpand = (label: string) => {
    setExpandedItems(prev =>
      prev.includes(label) ? prev.filter(i => i !== label) : [...prev, label]
    );
  };

  const isActive = (path: string) => location.pathname === path;

  const handleNavClick = () => {
    if (isMobile && onMobileClose) onMobileClose();
  };

  if (isMobile) {
    return (
      <aside className={`fixed left-0 top-0 h-full bg-sidebar border-r border-sidebar-border z-50 w-64 flex flex-col transition-transform duration-300 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <img src={advocateIcon} alt="LegalCase" className="w-5 h-5 invert" />
            </div>
            <span className="font-bold text-sidebar-foreground text-sm">LegalCase</span>
          </div>
          <button onClick={onMobileClose} className="p-1 rounded hover:bg-accent">
            <X className="w-5 h-5 text-sidebar-foreground" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-2">
          {navSections.map(section => (
            <div key={section.title} className="mb-2">
              <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {section.title}
              </p>
              {section.items.map(item => (
                <div key={item.label}>
                  {item.children ? (
                    <>
                      <button
                        onClick={() => toggleExpand(item.label)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-accent ${
                          isActive(item.path) ? "bg-accent text-accent-foreground font-medium" : "text-sidebar-foreground"
                        }`}
                      >
                        <IconImg name={item.iconName} className="w-4 h-4 shrink-0" />
                        <span className="flex-1 text-left">{item.label}</span>
                        {expandedItems.includes(item.label) ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                      </button>
                      {expandedItems.includes(item.label) && (
                        <div className="ml-4">
                          {item.children.map(child => (
                            <Link key={child.path} to={child.path} onClick={handleNavClick}
                              className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors hover:bg-accent ${
                                isActive(child.path) ? "text-primary font-medium" : "text-sidebar-foreground"
                              }`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />{child.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <Link to={item.path} onClick={handleNavClick}
                      className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-accent ${
                        isActive(item.path) ? "bg-accent text-accent-foreground font-medium" : "text-sidebar-foreground"
                      }`}>
                      <IconImg name={item.iconName} className="w-4 h-4 shrink-0" /><span>{item.label}</span>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          ))}
        </nav>
      </aside>
    );
  }

  return (
    <aside className={`fixed left-0 top-0 h-full bg-sidebar border-r border-sidebar-border z-40 transition-all duration-300 ${collapsed ? "w-16" : "w-56"} flex flex-col`}>
      <div className="flex items-center gap-2 p-4 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <img src={advocateIcon} alt="LegalCase" className="w-5 h-5 invert" />
        </div>
        {!collapsed && <span className="font-bold text-sidebar-foreground text-sm">LegalCase</span>}
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        {navSections.map(section => (
          <div key={section.title} className="mb-2">
            {!collapsed && (
              <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {section.title}
              </p>
            )}
            {section.items.map(item => (
              <div key={item.label}>
                {item.children ? (
                  <>
                    <button
                      onClick={() => toggleExpand(item.label)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-accent ${
                        isActive(item.path) ? "bg-accent text-accent-foreground font-medium" : "text-sidebar-foreground"
                      }`}
                    >
                      <IconImg name={item.iconName} className="w-4 h-4 shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 text-left">{item.label}</span>
                          {expandedItems.includes(item.label) ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                        </>
                      )}
                    </button>
                    {!collapsed && expandedItems.includes(item.label) && (
                      <div className="ml-4">
                        {item.children.map(child => (
                          <Link key={child.path} to={child.path}
                            className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors hover:bg-accent ${
                              isActive(child.path) ? "text-primary font-medium" : "text-sidebar-foreground"
                            }`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />{child.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Link to={item.path}
                    className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-accent ${
                      isActive(item.path) ? "bg-accent text-accent-foreground font-medium" : "text-sidebar-foreground"
                    }`}>
                    <IconImg name={item.iconName} className="w-4 h-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                )}
              </div>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
