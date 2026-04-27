import { useState, useMemo } from "react";
import { Search, FileText, Wallet, Receipt, Clock, AlertCircle, ArrowUpRight, ArrowDownRight, CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { subDays, subMonths, subYears, isAfter } from "date-fns";

const periodOptions = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "180", label: "Last 6 months" },
  { value: "365", label: "Last 1 year" },
  { value: "all", label: "All Time" },
];

function formatCurrency(n: number) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

interface Props {
  invoices: any[];
  expenses: any[];
}

export function InvoiceOverview({ invoices, expenses }: Props) {
  const [period, setPeriod] = useState("30");
  const [search, setSearch] = useState("");

  const cutoff = useMemo(() => {
    if (period === "all") return null;
    return subDays(new Date(), parseInt(period));
  }, [period]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      if (cutoff && inv.created_at && !isAfter(new Date(inv.created_at), cutoff)) return false;
      return true;
    });
  }, [invoices, cutoff]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter(exp => {
      if (cutoff && exp.expense_date && !isAfter(new Date(exp.expense_date), cutoff)) return false;
      return true;
    });
  }, [expenses, cutoff]);

  const stats = useMemo(() => {
    const raised = filteredInvoices.length;
    const invoiceAmount = filteredInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
    const paymentReceived = filteredInvoices.filter(i => i.status === "paid").reduce((s, i) => s + Number(i.total || 0), 0);
    const totalExpenses = filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const paymentDue = filteredInvoices.filter(i => i.status === "sent" || i.status === "draft").reduce((s, i) => s + Number(i.total || 0), 0);
    const paymentOverdue = filteredInvoices.filter(i => i.status === "overdue").reduce((s, i) => s + Number(i.total || 0), 0);
    return { raised, invoiceAmount, paymentReceived, totalExpenses, paymentDue, paymentOverdue };
  }, [filteredInvoices, filteredExpenses]);

  // Client-wise summary
  const clientSummary = useMemo(() => {
    const map: Record<string, { name: string; cases: Set<string>; invoiceAmount: number; amountReceived: number }> = {};
    for (const inv of filteredInvoices) {
      const clientName = (inv as any).clients?.name || "Unknown";
      const clientId = inv.client_id || "unknown";
      if (!map[clientId]) map[clientId] = { name: clientName, cases: new Set(), invoiceAmount: 0, amountReceived: 0 };
      if (inv.case_id) map[clientId].cases.add(inv.case_id);
      map[clientId].invoiceAmount += Number(inv.total || 0);
      if (inv.status === "paid") map[clientId].amountReceived += Number(inv.total || 0);
    }
    return Object.values(map)
      .filter(c => c.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => b.invoiceAmount - a.invoiceAmount);
  }, [filteredInvoices, search]);

  const statCards = [
    { label: "Total Invoiced", value: formatCurrency(stats.invoiceAmount), icon: FileText, color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/20" },
    { label: "Payment Received", value: formatCurrency(stats.paymentReceived), icon: Wallet, color: "text-emerald-500", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
    { label: "Payment Due", value: formatCurrency(stats.paymentDue), icon: Clock, color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/20" },
    { label: "Payment Overdue", value: formatCurrency(stats.paymentOverdue), icon: AlertCircle, color: "text-rose-500", bg: "bg-rose-500/10", border: "border-rose-500/20", highlight: stats.paymentOverdue > 0 },
    { label: "Total Expenses", value: formatCurrency(stats.totalExpenses), icon: Receipt, color: "text-purple-500", bg: "bg-purple-500/10", border: "border-purple-500/20" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Top Controls Area */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card border border-border shadow-sm rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <CalendarDays className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Billing Period</h3>
            <p className="text-xs text-muted-foreground">Select the timeframe for your financial overview.</p>
          </div>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-48 shadow-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {periodOptions.map(p => (
              <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Stat Cards - Grid Layout Upgrade */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card, i) => (
          <div
            key={i}
            className={`relative overflow-hidden bg-card border shadow-sm rounded-xl p-5 transition-all hover:shadow-md ${card.highlight ? "ring-1 ring-rose-500/50" : card.border}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase mb-1">
                  {card.label}
                </p>
                <p className={`text-2xl font-bold tracking-tight ${card.highlight ? "text-rose-600 dark:text-rose-400" : "text-foreground"}`}>
                  {card.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-xl ${card.bg}`}>
                <card.icon className={`w-5 h-5 ${card.color}`} strokeWidth={2.5} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Client-wise Table */}
      <div className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
        <div className="p-5 border-b border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-foreground">Client Revenue Breakdown</h3>
            <p className="text-xs text-muted-foreground mt-1">Detailed view of invoicing and receipts per client.</p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search clients..."
              className="pl-9 w-full sm:w-64 bg-background shadow-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left py-4 px-6 font-semibold text-muted-foreground">Client Name</th>
                <th className="text-center py-4 px-6 font-semibold text-muted-foreground">Active Cases</th>
                <th className="text-right py-4 px-6 font-semibold text-muted-foreground">Total Invoiced</th>
                <th className="text-right py-4 px-6 font-semibold text-muted-foreground">Amount Received</th>
              </tr>
            </thead>
            <tbody>
              {clientSummary.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="w-8 h-8 text-muted-foreground/30" />
                      <p>No revenue data found for this period</p>
                    </div>
                  </td>
                </tr>
              ) : (
                clientSummary.map((c, i) => (
                  <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="py-4 px-6 font-medium flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-primary font-bold shadow-sm">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-foreground">{c.name}</span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="inline-flex items-center justify-center bg-muted px-2.5 py-0.5 rounded-full text-xs font-medium text-muted-foreground">
                        {c.cases.size} {c.cases.size === 1 ? 'Case' : 'Cases'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right font-medium text-foreground">
                      {c.invoiceAmount.toLocaleString("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0 })}
                    </td>
                    <td className="py-4 px-6 text-right font-medium text-emerald-600 dark:text-emerald-400">
                      {c.amountReceived.toLocaleString("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0 })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
