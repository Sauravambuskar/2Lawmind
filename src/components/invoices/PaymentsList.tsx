import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Download, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { usePagination } from "@/hooks/usePagination";
import { TablePagination } from "@/components/TablePagination";
import { exportToCSV } from "@/lib/export";

interface Props {
  invoices: any[];
}

export function PaymentsList({ invoices }: Props) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [payDialog, setPayDialog] = useState<any>(null);
  const [paidDate, setPaidDate] = useState("");

  const paidInvoices = invoices.filter(inv => inv.status === "paid");

  const filtered = paidInvoices.filter(inv =>
    (inv.invoice_number || "").toLowerCase().includes(search.toLowerCase()) ||
    ((inv as any).clients?.name || "").toLowerCase().includes(search.toLowerCase())
  );

  const unpaidInvoices = invoices.filter(inv => inv.status === "sent" || inv.status === "draft" || inv.status === "overdue");

  const markPaidMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("invoices").update({ status: "paid", paid_date: paidDate || new Date().toISOString().slice(0, 10) }).eq("id", payDialog.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setPayDialog(null);
      setPaidDate("");
      toast.success("Invoice marked as paid");
    },
    onError: (e) => toast.error(e.message),
  });

  const { paginatedItems, currentPage, totalPages, totalItems, startIndex, nextPage, prevPage, goToPage } = usePagination(filtered);

  const totalReceived = paidInvoices.reduce((s, i) => s + Number(i.total || 0), 0);

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Total Payments Received</p>
          <p className="text-2xl font-bold text-foreground">₹{totalReceived.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Paid Invoices</p>
          <p className="text-2xl font-bold text-foreground">{paidInvoices.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Awaiting Payment</p>
          <p className="text-2xl font-bold text-destructive">{unpaidInvoices.length}</p>
        </div>
      </div>

      {/* Unpaid invoices - quick actions */}
      {unpaidInvoices.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-sm font-semibold text-foreground mb-4">Pending — Mark as Paid</h3>
          <div className="space-y-2">
            {unpaidInvoices.slice(0, 5).map(inv => (
              <div key={inv.id} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 border border-border">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono">{inv.invoice_number}</span>
                  <span className="text-sm text-muted-foreground">{(inv as any).clients?.name || "—"}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">₹{Number(inv.total).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                  <Badge variant={inv.status === "overdue" ? "destructive" : "outline"}>{inv.status}</Badge>
                  <Button size="sm" variant="outline" onClick={() => { setPayDialog(inv); setPaidDate(new Date().toISOString().slice(0, 10)); }}>
                    <CheckCircle className="w-3.5 h-3.5 mr-1" /> Mark Paid
                  </Button>
                </div>
              </div>
            ))}
            {unpaidInvoices.length > 5 && <p className="text-xs text-muted-foreground text-center mt-2">+{unpaidInvoices.length - 5} more pending invoices</p>}
          </div>
        </div>
      )}

      {/* Paid invoices table */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Payment History</h3>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => exportToCSV(filtered.map(inv => ({ invoice: inv.invoice_number, client: (inv as any).clients?.name || "", amount: inv.total, paid_date: inv.paid_date || "" })), "payments")}>
              <Download className="w-4 h-4 mr-2" /> Export
            </Button>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search payments..." className="pl-9 w-56" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Invoice #</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Client</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Amount</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Paid Date</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">No payments found</td></tr>
              ) : paginatedItems.map(inv => (
                <tr key={inv.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4 text-sm font-mono">{inv.invoice_number}</td>
                  <td className="py-3 px-4 text-sm">{(inv as any).clients?.name || "—"}</td>
                  <td className="py-3 px-4 text-sm text-right font-medium">₹{Number(inv.total).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                  <td className="py-3 px-4 text-sm">{inv.paid_date ? format(new Date(inv.paid_date), "PP") : "—"}</td>
                  <td className="py-3 px-4"><Badge variant="default">Paid</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TablePagination currentPage={currentPage} totalPages={totalPages} totalItems={totalItems} startIndex={startIndex} pageSize={10} onPrev={prevPage} onNext={nextPage} onGoTo={goToPage} />
      </div>

      {/* Mark paid dialog */}
      <Dialog open={!!payDialog} onOpenChange={v => { if (!v) setPayDialog(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Mark Invoice as Paid</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">Invoice: <span className="font-mono font-medium text-foreground">{payDialog?.invoice_number}</span></p>
            <p className="text-sm text-muted-foreground">Amount: <span className="font-medium text-foreground">₹{Number(payDialog?.total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span></p>
            <div className="grid gap-2">
              <Label>Payment Date</Label>
              <Input type="date" value={paidDate} onChange={e => setPaidDate(e.target.value)} />
            </div>
          </div>
          <Button onClick={() => markPaidMutation.mutate()} disabled={markPaidMutation.isPending}>
            {markPaidMutation.isPending ? "Saving..." : "Confirm Payment"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
