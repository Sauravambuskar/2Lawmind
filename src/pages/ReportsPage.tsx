import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line } from "recharts";
import { format, subMonths } from "date-fns";
import { DollarSign, Briefcase, Users, FileText } from "lucide-react";

export default function ReportsPage() {
  const { data: caseStats } = useQuery({
    queryKey: ["report-cases"],
    queryFn: async () => {
      const { data } = await supabase.from("cases").select("status, created_at");
      if (!data) return { byStatus: [], byMonth: [], total: 0 };
      const statusMap: Record<string, number> = {};
      data.forEach(c => { statusMap[c.status] = (statusMap[c.status] || 0) + 1; });
      const byStatus = Object.entries(statusMap).map(([name, value]) => ({ name, value }));
      const now = new Date();
      const byMonth = Array.from({ length: 6 }, (_, i) => {
        const d = subMonths(now, 5 - i);
        const key = format(d, "yyyy-MM");
        return { month: format(d, "MMM"), value: data.filter(c => c.created_at.startsWith(key)).length };
      });
      return { byStatus, byMonth, total: data.length };
    },
  });

  const { data: invoiceStats } = useQuery({
    queryKey: ["report-invoices"],
    queryFn: async () => {
      const { data } = await supabase.from("invoices").select("amount, total, status, created_at");
      if (!data) return { revenue: 0, paid: 0, pending: 0, byMonth: [] };
      const paid = data.filter(i => i.status === "paid").reduce((s, i) => s + Number(i.total), 0);
      const pending = data.filter(i => i.status !== "paid" && i.status !== "cancelled").reduce((s, i) => s + Number(i.total), 0);
      const now = new Date();
      const byMonth = Array.from({ length: 6 }, (_, i) => {
        const d = subMonths(now, 5 - i);
        const key = format(d, "yyyy-MM");
        const monthRevenue = data.filter(inv => inv.created_at.startsWith(key) && inv.status === "paid").reduce((s, inv) => s + Number(inv.total), 0);
        return { month: format(d, "MMM"), value: monthRevenue };
      });
      return { revenue: paid + pending, paid, pending, byMonth };
    },
  });

  const { data: expenseStats } = useQuery({
    queryKey: ["report-expenses"],
    queryFn: async () => {
      const { data } = await supabase.from("expenses").select("amount, category, expense_date");
      if (!data) return { total: 0, byCategory: [], byMonth: [] };
      const total = data.reduce((s, e) => s + Number(e.amount), 0);
      const catMap: Record<string, number> = {};
      data.forEach(e => { const cat = e.category || "Uncategorized"; catMap[cat] = (catMap[cat] || 0) + Number(e.amount); });
      const byCategory = Object.entries(catMap).map(([name, value]) => ({ name, value }));
      const now = new Date();
      const byMonth = Array.from({ length: 6 }, (_, i) => {
        const d = subMonths(now, 5 - i);
        const key = format(d, "yyyy-MM");
        return { month: format(d, "MMM"), value: data.filter(e => e.expense_date.startsWith(key)).reduce((s, e) => s + Number(e.amount), 0) };
      });
      return { total, byCategory, byMonth };
    },
  });

  const { data: clientCount = 0 } = useQuery({
    queryKey: ["report-clients"],
    queryFn: async () => { const { count } = await supabase.from("clients").select("*", { count: "exact", head: true }); return count || 0; },
  });

  const pieColors = ["hsl(255, 65%, 55%)", "hsl(30, 90%, 60%)", "hsl(145, 60%, 45%)", "hsl(0, 70%, 55%)", "hsl(210, 70%, 55%)"];

  return (
    <div>
      <PageHeader title="Reports" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "System Setup" }, { label: "Reports" }]} />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-2"><Briefcase className="w-5 h-5 text-primary" /><span className="text-sm text-muted-foreground">Total Cases</span></div>
          <p className="text-2xl font-bold text-foreground">{caseStats?.total ?? 0}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-2"><Users className="w-5 h-5 text-primary" /><span className="text-sm text-muted-foreground">Total Clients</span></div>
          <p className="text-2xl font-bold text-foreground">{clientCount}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-2"><DollarSign className="w-5 h-5 text-stat-green" /><span className="text-sm text-muted-foreground">Revenue (Paid)</span></div>
          <p className="text-2xl font-bold text-foreground">${(invoiceStats?.paid ?? 0).toFixed(2)}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-2"><FileText className="w-5 h-5 text-stat-orange" /><span className="text-sm text-muted-foreground">Total Expenses</span></div>
          <p className="text-2xl font-bold text-foreground">${(expenseStats?.total ?? 0).toFixed(2)}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Case Status Distribution</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={caseStats?.byStatus || []} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {(caseStats?.byStatus || []).map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Cases Per Month</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={caseStats?.byMonth || []}>
                <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="value" fill="hsl(255, 65%, 55%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Monthly Revenue</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={invoiceStats?.byMonth || []}>
                <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number) => `$${v.toFixed(2)}`} />
                <Line type="monotone" dataKey="value" stroke="hsl(145, 60%, 45%)" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Expenses by Category</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expenseStats?.byCategory || []} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: $${value.toFixed(0)}`}>
                  {(expenseStats?.byCategory || []).map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => `$${v.toFixed(2)}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Expenses */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">Monthly Expenses Trend</h3>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={expenseStats?.byMonth || []}>
              <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: number) => `$${v.toFixed(2)}`} />
              <Bar dataKey="value" fill="hsl(30, 90%, 60%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
