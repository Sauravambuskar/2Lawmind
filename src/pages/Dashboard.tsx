import { TrendingUp, CalendarClock, AlertTriangle, Clock } from "lucide-react";
import { IconImg } from "@/components/IconImg";
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { format, startOfMonth, subMonths, formatDistanceToNow, addDays, isAfter, isBefore } from "date-fns";
import { useAuth } from "@/hooks/useAuth";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: profile } = useQuery({
    queryKey: ["dashboard-profile"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name").eq("user_id", user!.id).single();
      return data;
    },
    enabled: !!user,
  });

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
      const { data } = await supabase.from("hearings").select("purpose, hearing_date, court_name, cases(title)").gte("hearing_date", now.toISOString()).lte("hearing_date", soon.toISOString()).order("hearing_date", { ascending: true }).limit(5);
      return data || [];
    },
  });

  const { data: overdueInvoices = [] } = useQuery({
    queryKey: ["dashboard-overdue-invoices"],
    queryFn: async () => {
      const now = new Date().toISOString().split("T")[0];
      const { data } = await supabase.from("invoices").select("invoice_number, total, due_date, clients(name)").lt("due_date", now).neq("status", "paid").neq("status", "cancelled").order("due_date", { ascending: true }).limit(5);
      return data || [];
    },
  });

  const { data: caseCounts } = useQuery({
    queryKey: ["dashboard-cases"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cases").select("status");
      if (error) throw error;
      const total = data.length;
      const open = data.filter(c => c.status === "open" || c.status === "in-progress").length;
      const closed = data.filter(c => c.status === "closed" || c.status === "won" || c.status === "lost").length;
      const pending = total - open - closed;
      return { total, open, closed, pending };
    },
  });

  const { data: clientCount = 0 } = useQuery({
    queryKey: ["dashboard-clients"],
    queryFn: async () => {
      const { count, error } = await supabase.from("clients").select("*", { count: "exact", head: true });
      if (error) throw error;
      return count || 0;
    },
  });

  const { data: hearingData } = useQuery({
    queryKey: ["dashboard-hearings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("hearings").select("hearing_date, status");
      if (error) throw error;
      const today = new Date().toDateString();
      const todayHearings = data.filter(h => new Date(h.hearing_date).toDateString() === today);
      return { total: data.length, today: todayHearings.length };
    },
  });

  const { data: adviceStats } = useQuery({
    queryKey: ["dashboard-advice"],
    queryFn: async () => {
      const { data, error } = await supabase.from("advice").select("advice_date");
      if (error) throw error;
      const now = new Date();
      const months: { month: string; value: number }[] = [];
      for (let i = 10; i >= 0; i--) {
        const d = subMonths(now, i);
        const key = format(d, "yyyy-MM");
        const label = format(d, "MMM");
        const count = data.filter(a => a.advice_date?.startsWith(key)).length;
        months.push({ month: label, value: count });
      }
      const thisMonth = data.filter(a => a.advice_date?.startsWith(format(now, "yyyy-MM"))).length;
      return { chart: months, total: data.length, thisMonth };
    },
  });

  const { data: casesChart } = useQuery({
    queryKey: ["dashboard-cases-chart"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cases").select("created_at");
      if (error) throw error;
      const now = new Date();
      const months: { month: string; value: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = subMonths(now, i);
        const key = format(d, "yyyy-MM");
        const label = format(d, "MMM");
        const count = data.filter(c => c.created_at.startsWith(key)).length;
        months.push({ month: label, value: count });
      }
      return months;
    },
  });

  const stats = [
    { label: "Total Cases", value: caseCounts?.total ?? 0, users: clientCount, color: "bg-stat-orange" },
    { label: "Open Cases", value: caseCounts?.open ?? 0, users: clientCount, color: "bg-stat-green" },
    { label: "Closed Cases", value: caseCounts?.closed ?? 0, users: clientCount, color: "bg-stat-purple" },
    { label: "Pending Cases", value: caseCounts?.pending ?? 0, users: clientCount, color: "bg-stat-violet" },
  ];

  const pieData = caseCounts && caseCounts.total > 0
    ? [
        { name: "Open", value: Math.round((caseCounts.open / caseCounts.total) * 100), color: "hsl(210, 70%, 55%)" },
        { name: "Closed", value: Math.round((caseCounts.closed / caseCounts.total) * 100), color: "hsl(30, 90%, 60%)" },
        { name: "Pending", value: Math.round((caseCounts.pending / caseCounts.total) * 100), color: "hsl(45, 90%, 55%)" },
      ]
    : [{ name: "No Data", value: 100, color: "hsl(230, 15%, 85%)" }];

  const quickActions = [
    { label: "Add Client", iconName: "client", path: "/clients" },
    { label: "Add Advocate", iconName: "advocate", path: "/advocates" },
    { label: "Add User", iconName: "users", path: "/staff/users" },
    { label: "View Report", iconName: "reports", path: "/invoices" },
    { label: "View Profile", iconName: "profile", path: "/clients" },
    { label: "Create New Case", iconName: "cases", path: "/cases" },
    { label: "View Documents", iconName: "document", path: "/documents" },
    { label: "View Expenses", iconName: "expense", path: "/expenses" },
  ];

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good Morning";
    if (h < 17) return "Good Afternoon";
    return "Good Evening";
  })();

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "User";

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-card border border-border rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">{greeting}, {displayName}!</h2>
          <p className="text-sm text-muted-foreground mt-1">Here's an overview of your legal practice today.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate("/cases")} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
            New Case
          </button>
          <button onClick={() => navigate("/clients")} className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
            Add Client
          </button>
        </div>
      </div>

      {/* Alerts */}
      {(upcomingHearings.length > 0 || overdueInvoices.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {upcomingHearings.length > 0 && (
            <div className="bg-card border border-stat-orange/30 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-stat-orange" /> Upcoming Hearings
              </h3>
              <div className="space-y-2">
                {upcomingHearings.map((h: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium text-foreground">{h.purpose || (h.cases as any)?.title || "Hearing"}</p>
                      <p className="text-xs text-muted-foreground">{h.court_name || "Court TBD"}</p>
                    </div>
                    <span className="text-xs font-medium text-stat-orange">{format(new Date(h.hearing_date), "MMM d, h:mm a")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {overdueInvoices.length > 0 && (
            <div className="bg-card border border-destructive/30 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" /> Overdue Invoices
              </h3>
              <div className="space-y-2">
                {overdueInvoices.map((inv: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium text-foreground">#{inv.invoice_number}</p>
                      <p className="text-xs text-muted-foreground">{(inv.clients as any)?.name || "No client"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-destructive">${Number(inv.total).toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">Due {inv.due_date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(stat => (
          <div key={stat.label} className={`${stat.color} rounded-xl p-5 text-secondary-foreground relative overflow-hidden`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium opacity-90">{stat.label}</span>
              <TrendingUp className="w-5 h-5 opacity-70" />
            </div>
            <div className="flex items-end justify-between">
              <span className="text-4xl font-bold">{stat.value}</span>
              <div className="flex items-center gap-1 text-sm opacity-80">
                <IconImg name="users" className="w-4 h-4 invert" />
                <span>{stat.users}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map(action => (
          <button
            key={action.label}
            onClick={() => navigate(action.path)}
            className="flex items-center gap-4 bg-card border border-border rounded-xl px-5 py-4 hover:border-primary/30 hover:shadow-sm transition-all text-left"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <IconImg name={action.iconName} className="w-5 h-5" />
            </div>
            <span className="text-sm font-medium text-foreground">{action.label}</span>
          </button>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Hearings */}
        <div className="bg-stat-purple rounded-xl p-5 text-secondary-foreground">
          <h3 className="text-lg font-semibold">Total Hearings</h3>
          <p className="text-3xl font-bold mt-1">{hearingData?.total ?? 0}</p>
          <div className="mt-4 pt-4 border-t border-secondary-foreground/20">
            <h4 className="font-semibold">Today's Hearings</h4>
            <p className="text-sm opacity-80 mt-1">
              {hearingData?.today ? `${hearingData.today} hearing(s) today` : "No hearing for today"}
            </p>
          </div>
        </div>

        {/* Case Status Pie */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-base font-semibold text-foreground mb-4">Current Case Status</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name} ${value}%`}>
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Advice + Cases */}
        <div className="space-y-4">
          <div className="bg-stat-purple rounded-xl p-4 text-secondary-foreground">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold">Advice Per Month</h3>
              <span className="text-sm">{adviceStats?.thisMonth ?? 0} this month</span>
            </div>
            <div className="h-20">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={adviceStats?.chart || []}>
                  <Line type="monotone" dataKey="value" stroke="white" strokeWidth={2} dot={{ r: 3, fill: "white" }} />
                  <XAxis dataKey="month" tick={{ fill: "white", fontSize: 10 }} axisLine={false} tickLine={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-between mt-2 text-sm">
              <div><span className="font-bold">{adviceStats?.total ?? 0}</span> Total Advice</div>
              <div><span className="font-bold">{adviceStats?.thisMonth ?? 0}</span> This Month</div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-2">Cases Per Month ↑</h3>
            <div className="h-20">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={casesChart || []}>
                  <Bar dataKey="value" fill="hsl(145, 60%, 45%)" radius={[2, 2, 0, 0]} />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" /> Recent Activity
          </h3>
          <div className="space-y-3">
            {recentActivity.map((item, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium px-2 py-1 rounded-full bg-primary/10 text-primary">{item.type}</span>
                  <span className="text-sm text-foreground">{item.label}</span>
                </div>
                <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(item.time), { addSuffix: true })}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
