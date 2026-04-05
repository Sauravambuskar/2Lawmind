import { useState, useMemo } from "react";
import { Search } from "lucide-react";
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
    { label: "PERIOD", value: periodOptions.find(p => p.value === period)?.label || "", isSelect: true },
    { label: "INVOICE(S) RAISED", value: String(stats.raised) },
    { label: "INVOICE AMOUNT", value: formatCurrency(stats.invoiceAmount) },
    { label: "PAYMENT RECEIVED", value: formatCurrency(stats.paymentReceived) },
    { label: "TOTAL EXPENSES", value: formatCurrency(stats.totalExpenses) },
    { label: "PAYMENT DUE", value: formatCurrency(stats.paymentDue) },
    { label: "PAYMENT OVERDUE", value: formatCurrency(stats.paymentOverdue), highlight: stats.paymentOverdue > 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Summary stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {statCards.map((card, i) => (
          <div
            key={i}
            className={`bg-card border rounded-lg p-4 text-center ${card.highlight ? "border-destructive bg-destructive/5" : "border-border"}`}
          >
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase mb-2">
              {card.label}
            </p>
            {card.isSelect ? (
              <Select value={period} onValueChange={setPeriod}>
                <SelectTrigger className="h-8 text-sm border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {periodOptions.map(p => (
                    <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className={`text-lg font-bold ${card.highlight ? "text-destructive" : "text-foreground"}`}>
                {card.value}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Client-wise table */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-end mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search clients..."
              className="pl-9 w-64"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Name</th>
                <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">No. of Cases</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Invoice Amount (₹)</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Amount Received (₹)</th>
              </tr>
            </thead>
            <tbody>
              {clientSummary.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted-foreground">No data found</td>
                </tr>
              ) : (
                clientSummary.map((c, i) => (
                  <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3 px-4 text-sm font-medium flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-primary/15 flex items-center justify-center text-[10px] text-primary font-bold">⊕</span>
                      {c.name}
                    </td>
                    <td className="py-3 px-4 text-sm text-center">{c.cases.size}</td>
                    <td className="py-3 px-4 text-sm text-right">{c.invoiceAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                    <td className="py-3 px-4 text-sm text-right">{c.amountReceived.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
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
