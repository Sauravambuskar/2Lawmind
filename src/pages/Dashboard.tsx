import { TrendingUp, Users, UserPlus, Eye, Plus, FileText, Phone, Image } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar } from "recharts";

const stats = [
  { label: "Total Cases", value: 14, users: 12, color: "bg-stat-orange" },
  { label: "Open Cases", value: 9, users: 12, color: "bg-stat-green" },
  { label: "Closed Cases", value: 4, users: 12, color: "bg-stat-purple" },
  { label: "Pending Cases", value: 1, users: 12, color: "bg-stat-violet" },
];

const quickActions = [
  { label: "Add Client", icon: UserPlus },
  { label: "Add Advocate", icon: Users },
  { label: "Add User", icon: UserPlus },
  { label: "View Report", icon: FileText },
  { label: "View Profile", icon: Eye },
  { label: "Create New Case", icon: Plus },
  { label: "Create New Contact", icon: Phone },
  { label: "Add Notes", icon: Image },
];

const pieData = [
  { name: "Open", value: 64.3, color: "hsl(210, 70%, 55%)" },
  { name: "Closed", value: 28.6, color: "hsl(30, 90%, 60%)" },
  { name: "Pending", value: 7.1, color: "hsl(45, 90%, 55%)" },
];

const adviceData = [
  { month: "Feb", value: 0 }, { month: "Mar", value: 0 }, { month: "Apr", value: 0 },
  { month: "May", value: 0 }, { month: "Jun", value: 0 }, { month: "Jul", value: 0 },
  { month: "Aug", value: 0 }, { month: "Sep", value: 0 }, { month: "Oct", value: 0 },
  { month: "Nov", value: 0 }, { month: "Dec", value: 0 },
];

const casesData = [
  { month: "Jan", value: 1 }, { month: "Feb", value: 0 }, { month: "Mar", value: 0 },
  { month: "Apr", value: 0 }, { month: "May", value: 0 }, { month: "Jun", value: 0 },
];

export default function Dashboard() {
  return (
    <div className="space-y-6">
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
                <Users className="w-4 h-4" />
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
            className="flex items-center gap-4 bg-card border border-border rounded-xl px-5 py-4 hover:border-primary/30 hover:shadow-sm transition-all text-left"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <action.icon className="w-5 h-5 text-primary" />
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
          <p className="text-3xl font-bold mt-1">5</p>
          <div className="mt-4 pt-4 border-t border-secondary-foreground/20">
            <h4 className="font-semibold">Today's Hearings</h4>
            <p className="text-sm opacity-80 mt-1">No hearing for today</p>
          </div>
        </div>

        {/* Case Status Pie */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-base font-semibold text-foreground mb-4">Current Case Status</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ value }) => `${value}%`}>
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Advice + Cases */}
        <div className="space-y-4">
          <div className="bg-stat-purple rounded-xl p-4 text-secondary-foreground">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold">Advice Per Month</h3>
              <span className="text-sm">0%</span>
            </div>
            <div className="h-20">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={adviceData}>
                  <Line type="monotone" dataKey="value" stroke="white" strokeWidth={2} dot={{ r: 3, fill: "white" }} />
                  <XAxis dataKey="month" tick={{ fill: "white", fontSize: 10 }} axisLine={false} tickLine={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-between mt-2 text-sm">
              <div><span className="font-bold">14</span> Total Advice</div>
              <div><span className="font-bold">0</span> This Month</div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-2">Cases Per Month ↑</h3>
            <div className="h-20">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={casesData}>
                  <Bar dataKey="value" fill="hsl(145, 60%, 45%)" radius={[2, 2, 0, 0]} />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
