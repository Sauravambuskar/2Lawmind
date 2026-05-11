import {
  TrendingUp, Users, UserPlus, Eye, Plus, FileText, Phone, Image,
  Clock, AlertTriangle, CalendarClock, BriefcaseBusiness,
  CheckCircle2, AlertCircle, ChevronRight, Scale,
} from "lucide-react";
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar, CartesianGrid,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { format, subMonths, formatDistanceToNow, addDays } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { CASE_STATUSES, CURRENCY, LOCALE } from "@/lib/constants";

// Build a full 0-filled month array and merge server data into it
function buildMonthSeries(
  serverRows: { yr_month: string; cnt: number }[],
  monthsBack: number,
): { month: string; value: number }[] {
  const now = new Date();
  const map = Object.fromEntries(serverRows.map(r => [r.yr_month, r.cnt]));
  return Array.from({ length: monthsBack + 1 }, (_, i) => {
    const d = subMonths(now, monthsBack - i);
    const key = format(d, "yyyy-MM");
    return { month: format(d, "MMM"), value: map[key] ?? 0 };
  });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: profile } = useQuery({
    queryKey: ["dashboard-profile"],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user!.id)
        .single();
      return data;
    },
    enabled: !!user,
  });

  // Recent activity — already efficient (limit 3 per table)
  const { data: recentActivity = [] } = useQuery({
    queryKey: ["dashboard-recent"],
    queryFn: async () => {
      const [cases, hearings, clients] = await Promise.all([
        supabase.from("cases").select("title, created_at").order("created_at", { ascending: false }).limit(3),
        supabase.from("hearings").select("purpose, created_at").order("created_at", { ascending: false }).limit(3),
        supabase.from("clients").select("name, created_at").order("created_at", { ascending: false }).limit(3),
      ]);
      const items = [
        ...(cases.data || []).map(c => ({ type: "Case", label: c.title, time: c.created_at })),
        ...(hearings.data || []).map(h => ({ type: "Hearing", label: h.purpose || "Hearing", time: h.created_at })),
        ...(clients.data || []).map(cl => ({ type: "Client", label: cl.name, time: cl.created_at })),
      ];
      return items.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 5);
    },
  });

  const { data: upcomingHearings = [] } = useQuery({
    queryKey: ["dashboard-upcoming-hearings"],
    queryFn: async () => {
      const now = new Date();
      const soon = addDays(now, 2);
      const { data } = await supabase
        .from("hearings")
        .select("purpose, hearing_date, court_name, cases(title)")
        .gte("hearing_date", now.toISOString())
        .lte("hearing_date", soon.toISOString())
        .order("hearing_date", { ascending: true })
        .limit(5);
      return data || [];
    },
  });

  const { data: overdueInvoices = [] } = useQuery({
    queryKey: ["dashboard-overdue-invoices"],
    queryFn: async () => {
      const now = new Date().toISOString().split("T")[0];
      const { data } = await supabase
        .from("invoices")
        .select("invoice_number, total, due_date, clients(name)")
        .lt("due_date", now)
        .neq("status", "paid")
        .neq("status", "cancelled")
        .order("due_date", { ascending: true })
        .limit(5);
      return data || [];
    },
  });

  // Server-side case status counts via RPC (no full-table scan on client)
  const { data: caseCounts } = useQuery({
    queryKey: ["dashboard-cases"],
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("get_case_status_counts");
      if (error) throw error;
      const rows: { status: string; cnt: number }[] = data || [];
      const byStatus = Object.fromEntries(rows.map(r => [r.status, Number(r.cnt)]));
      const open = (byStatus["open"] ?? 0) + (byStatus["in-progress"] ?? 0);
      const closed = CASE_STATUSES
        .filter(s => s === "closed" || s === "won" || s === "lost")
        .reduce((acc, s) => acc + (byStatus[s] ?? 0), 0);
      const total = rows.reduce((acc, r) => acc + Number(r.cnt), 0);
      const pending = total - open - closed;
      return { total, open, closed, pending };
    },
  });

  // Client count — already uses head:true (just a DB count, no rows returned)
  const { data: clientCount = 0 } = useQuery({
    queryKey: ["dashboard-clients"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("clients")
        .select("*", { count: "exact", head: true });
      if (error) throw error;
      return count || 0;
    },
  });

  // Hearing counts — server-side with filters
  const { data: hearingData } = useQuery({
    queryKey: ["dashboard-hearings"],
    queryFn: async () => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);

      const [totalRes, todayRes] = await Promise.all([
        supabase.from("hearings").select("*", { count: "exact", head: true }),
        supabase
          .from("hearings")
          .select("*", { count: "exact", head: true })
          .gte("hearing_date", todayStart.toISOString())
          .lte("hearing_date", todayEnd.toISOString()),
      ]);
      return { total: totalRes.count || 0, today: todayRes.count || 0 };
    },
  });

  // Monthly advice trend — server aggregation via RPC
  const { data: adviceStats } = useQuery({
    queryKey: ["dashboard-advice"],
    queryFn: async () => {
      const [rpcRes, thisMonthRes, totalRes] = await Promise.all([
        (supabase.rpc as any)("get_monthly_advice_counts", { months_back: 10 }),
        supabase
          .from("advice")
          .select("*", { count: "exact", head: true })
          .gte("advice_date", format(new Date(), "yyyy-MM") + "-01"),
        supabase.from("advice").select("*", { count: "exact", head: true }),
      ]);
      if (rpcRes.error) throw rpcRes.error;
      const chart = buildMonthSeries(rpcRes.data || [], 10);
      return {
        chart,
        total: totalRes.count || 0,
        thisMonth: thisMonthRes.count || 0,
      };
    },
  });

  // Monthly cases created trend — server aggregation via RPC
  const { data: casesChart } = useQuery({
    queryKey: ["dashboard-cases-chart"],
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("get_monthly_case_counts", { months_back: 5 });
      if (error) throw error;
      return buildMonthSeries(data || [], 5);
    },
  });

  const stats = [
    { label: "Total Cases",   value: caseCounts?.total ?? 0,   icon: BriefcaseBusiness, color: "text-blue-500",    bg: "bg-blue-500/10" },
    { label: "Open Cases",    value: caseCounts?.open ?? 0,    icon: Clock,             color: "text-amber-500",   bg: "bg-amber-500/10" },
    { label: "Closed Cases",  value: caseCounts?.closed ?? 0,  icon: CheckCircle2,      color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Pending Cases", value: caseCounts?.pending ?? 0, icon: AlertCircle,       color: "text-purple-500",  bg: "bg-purple-500/10" },
  ];

  const pieData =
    caseCounts && caseCounts.total > 0
      ? [
          { name: "Open",    value: Math.round((caseCounts.open    / caseCounts.total) * 100), color: "#3b82f6" },
          { name: "Closed",  value: Math.round((caseCounts.closed  / caseCounts.total) * 100), color: "#10b981" },
          { name: "Pending", value: Math.round((caseCounts.pending / caseCounts.total) * 100), color: "#f59e0b" },
        ]
      : [{ name: "No Data", value: 100, color: "hsl(var(--muted))" }];

  const quickActions = [
    { label: "Add Client",   icon: UserPlus,      path: "/clients" },
    { label: "Add Advocate", icon: Users,          path: "/advocates" },
    { label: "Add User",     icon: UserPlus,       path: "/staff/users" },
    { label: "View Report",  icon: FileText,       path: "/invoices" },
    { label: "View Profile", icon: Eye,            path: "/clients" },
    { label: "Create Case",  icon: Plus,           path: "/cases" },
    { label: "Documents",    icon: FileText,       path: "/documents" },
    { label: "Expenses",     icon: Image,          path: "/expenses" },
  ];

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good Morning";
    if (h < 17) return "Good Afternoon";
    return "Good Evening";
  })();

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "User";

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-card border border-border shadow-sm rounded-2xl p-8">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">Dashboard</span>
            </div>
            <h2 className="text-3xl font-bold text-foreground tracking-tight">{greeting}, {displayName}</h2>
            <p className="text-muted-foreground mt-1.5 text-base max-w-lg">Here's a comprehensive overview of your legal practice's performance and upcoming agenda.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => navigate("/cases")} className="px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-semibold shadow-sm hover:shadow-md hover:bg-primary/90 transition-all flex items-center gap-2">
              <Plus className="w-4 h-4" /> New Case
            </button>
            <button onClick={() => navigate("/clients")} className="px-5 py-2.5 bg-background border border-input text-foreground rounded-lg text-sm font-semibold shadow-sm hover:bg-muted transition-all flex items-center gap-2">
              <UserPlus className="w-4 h-4" /> Add Client
            </button>
          </div>
        </div>
      </div>

      {/* Alerts Row */}
      {(upcomingHearings.length > 0 || overdueInvoices.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {upcomingHearings.length > 0 && (
            <div className="bg-card border border-amber-500/20 shadow-sm rounded-xl p-5 overflow-hidden relative">
              <div className="absolute left-0 top-0 w-1 h-full bg-amber-500" />
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <div className="p-1.5 bg-amber-500/10 rounded-md"><CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-500" /></div>
                  Upcoming Hearings
                </h3>
                <button onClick={() => navigate("/hearings")} className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center">
                  View all <ChevronRight className="w-3 h-3 ml-0.5" />
                </button>
              </div>
              <div className="space-y-3">
                {upcomingHearings.map((h: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors border border-border/50">
                    <div>
                      <p className="text-sm font-semibold text-foreground line-clamp-1">{h.purpose || (h.cases as any)?.title || "Hearing"}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{h.court_name || "Court TBD"}</p>
                    </div>
                    <span className="text-xs font-semibold text-amber-600 dark:text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-md whitespace-nowrap">
                      {format(new Date(h.hearing_date), "MMM d, h:mm a")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {overdueInvoices.length > 0 && (
            <div className="bg-card border border-rose-500/20 shadow-sm rounded-xl p-5 overflow-hidden relative">
              <div className="absolute left-0 top-0 w-1 h-full bg-rose-500" />
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <div className="p-1.5 bg-rose-500/10 rounded-md"><AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-500" /></div>
                  Overdue Invoices
                </h3>
                <button onClick={() => navigate("/invoices")} className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center">
                  View all <ChevronRight className="w-3 h-3 ml-0.5" />
                </button>
              </div>
              <div className="space-y-3">
                {overdueInvoices.map((inv: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors border border-border/50">
                    <div>
                      <p className="text-sm font-semibold text-foreground">#{inv.invoice_number}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{(inv.clients as any)?.name || "No client"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-rose-600 dark:text-rose-500">
                        {CURRENCY}{Number(inv.total).toLocaleString(LOCALE, { minimumFractionDigits: 0 })}
                      </p>
                      <p className="text-[10px] uppercase font-semibold text-rose-500/70 mt-0.5">Due {inv.due_date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(stat => (
          <div key={stat.label} className="bg-card border border-border shadow-sm rounded-xl p-5 hover:shadow-md transition-all group">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{stat.label}</p>
                <h3 className="text-3xl font-bold text-foreground tracking-tight">{stat.value}</h3>
              </div>
              <div className={`p-2.5 rounded-xl ${stat.bg} group-hover:scale-110 transition-transform`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} strokeWidth={2.5} />
              </div>
            </div>
            <div className="flex items-center text-xs text-muted-foreground font-medium">
              <Users className="w-3.5 h-3.5 mr-1.5 opacity-70" />
              <span>{clientCount} associated clients</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Charts & Quick Actions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column: Charts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Advice Analytics */}
          <div className="bg-card border border-border shadow-sm rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-semibold text-foreground">Advice Trajectory</h3>
                <p className="text-xs text-muted-foreground mt-1">Monthly legal advice provided over time.</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-foreground">{adviceStats?.thisMonth ?? 0}</span>
                <p className="text-xs font-semibold text-emerald-500 uppercase tracking-wider mt-0.5">This Month</p>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={adviceStats?.chart || []} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} dy={10} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                    itemStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
                  />
                  <Line type="monotone" dataKey="value" name="Advice Given" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4, fill: "hsl(var(--primary))", strokeWidth: 2, stroke: "hsl(var(--background))" }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Case Status Distribution */}
            <div className="bg-card border border-border shadow-sm rounded-xl p-6">
              <h3 className="text-sm font-semibold text-foreground mb-1">Case Status</h3>
              <p className="text-xs text-muted-foreground mb-4">Distribution of current cases.</p>
              <div className="h-48 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={75} paddingAngle={4} dataKey="value" stroke="none">
                      {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }} itemStyle={{ fontWeight: 600 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-foreground">{caseCounts?.total || 0}</span>
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase">Total</span>
                </div>
              </div>
            </div>

            {/* Cases Growth */}
            <div className="bg-card border border-border shadow-sm rounded-xl p-6">
              <h3 className="text-sm font-semibold text-foreground mb-1">Cases Created</h3>
              <p className="text-xs text-muted-foreground mb-4">Monthly case intake volume.</p>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={casesChart || []} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} dy={10} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "hsl(var(--muted))" }} contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }} />
                    <Bar dataKey="value" name="Cases" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Actions & Activity */}
        <div className="space-y-6">

          {/* Quick Actions Panel */}
          <div className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
            <div className="p-5 border-b border-border bg-muted/20">
              <h3 className="text-sm font-semibold text-foreground">Quick Access</h3>
            </div>
            <div className="grid grid-cols-2 p-2">
              {quickActions.map(action => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.path)}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-lg hover:bg-muted/50 transition-colors text-center group"
                >
                  <div className="w-10 h-10 rounded-full bg-primary/5 group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                    <action.icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-xs font-medium text-foreground">{action.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Hearing Summary Card */}
          <div className="bg-gradient-to-br from-primary to-blue-700 rounded-xl p-6 text-primary-foreground shadow-md relative overflow-hidden">
            <div className="absolute right-0 top-0 opacity-10 translate-x-1/4 -translate-y-1/4">
              <Scale className="w-32 h-32" />
            </div>
            <div className="relative z-10">
              <h3 className="text-sm font-semibold text-primary-foreground/80 uppercase tracking-widest mb-1">Hearings Overview</h3>
              <p className="text-4xl font-bold mt-2">{hearingData?.total ?? 0}</p>
              <div className="mt-6 pt-5 border-t border-primary-foreground/20">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold">Today's Docket</h4>
                    <p className="text-xs opacity-80 mt-1">
                      {hearingData?.today ? `${hearingData.today} hearing(s) scheduled` : "No hearings scheduled"}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center backdrop-blur-sm">
                    <Scale className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          {recentActivity.length > 0 && (
            <div className="bg-card border border-border shadow-sm rounded-xl p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" /> Recent Activity
              </h3>
              <div className="space-y-4">
                {recentActivity.map((item, i) => (
                  <div key={i} className="flex gap-3 relative">
                    {i !== recentActivity.length - 1 && (
                      <div className="absolute left-1.5 top-6 bottom-[-16px] w-[2px] bg-border" />
                    )}
                    <div className="w-3 h-3 rounded-full bg-primary ring-4 ring-primary/20 mt-1.5 shrink-0 z-10" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground leading-snug">{item.label}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary">{item.type}</span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          • {formatDistanceToNow(new Date(item.time), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => navigate("/cases")} className="w-full mt-5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors">
                View Full History
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
