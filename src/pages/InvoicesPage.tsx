import { useState } from "react";
import { useMinLoader } from "@/hooks/useMinLoader";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Download } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { usePagination } from "@/hooks/usePagination";
import { TablePagination } from "@/components/TablePagination";
import { DeleteConfirm } from "@/components/DeleteConfirm";
import { exportToCSV } from "@/lib/export";
import { PageLoader } from "@/components/PageLoader";

const emptyForm = { invoice_number: "", amount: "", tax: "", client_id: "", case_id: "", due_date: "", notes: "", status: "draft" };
const invoiceStatuses = ["all", "draft", "sent", "paid", "overdue", "cancelled"];

export default function InvoicesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: async () => {
      const { data, error } = await supabase.from("invoices").select("*, clients(name), cases(title)").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const showLoader = useMinLoader(isLoading);

  if (showLoader) return <PageLoader />;

  const { data: clients = [] } = useQuery({ queryKey: ["clients"], queryFn: async () => { const { data } = await supabase.from("clients").select("id, name"); return data || []; } });
  const { data: cases = [] } = useQuery({ queryKey: ["cases"], queryFn: async () => { const { data } = await supabase.from("cases").select("id, title"); return data || []; } });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const amount = parseFloat(form.amount) || 0;
      const tax = parseFloat(form.tax) || 0;
      const payload = {
        invoice_number: form.invoice_number, amount, tax, total: amount + tax,
        client_id: form.client_id || null, case_id: form.case_id || null,
        due_date: form.due_date || null, notes: form.notes, status: form.status,
      };
      if (editId) {
        const { error } = await supabase.from("invoices").update(payload).eq("id", editId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("invoices").insert({ ...payload, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      closeDialog();
      toast.success(editId ? "Invoice updated" : "Invoice created");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("invoices").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["invoices"] }); toast.success("Deleted"); },
  });

  const closeDialog = () => { setOpen(false); setEditId(null); setForm(emptyForm); };
  const openEdit = (inv: any) => {
    setEditId(inv.id);
    setForm({ invoice_number: inv.invoice_number, amount: String(inv.amount), tax: String(inv.tax), client_id: inv.client_id || "", case_id: inv.case_id || "", due_date: inv.due_date || "", notes: inv.notes || "", status: inv.status });
    setOpen(true);
  };

  const filtered = invoices
    .filter(inv => inv.invoice_number.toLowerCase().includes(search.toLowerCase()))
    .filter(inv => statusFilter === "all" || inv.status === statusFilter);
  const statusColor = (s: string) => s === "paid" ? "default" : s === "sent" ? "secondary" : "outline";
  const { paginatedItems, currentPage, totalPages, totalItems, startIndex, nextPage, prevPage, goToPage } = usePagination(filtered);

  return (
    <div>
      <PageHeader title="Invoices" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Invoices" }]} />
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-end gap-3 mb-6 flex-wrap">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Filter status" /></SelectTrigger>
            <SelectContent>{invoiceStatuses.map(s => <SelectItem key={s} value={s}>{s === "all" ? "All Statuses" : s}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => exportToCSV(filtered.map(inv => ({ invoice_number: inv.invoice_number, client: (inv as any).clients?.name || "", amount: inv.amount, tax: inv.tax, total: inv.total, status: inv.status, due_date: inv.due_date || "" })), "invoices")}>
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search..." className="pl-9 w-64" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Dialog open={open} onOpenChange={v => { if (!v) closeDialog(); else setOpen(true); }}>
            <DialogTrigger asChild>
              <Button onClick={() => { setEditId(null); setForm(emptyForm); }}><Plus className="w-4 h-4 mr-2" /> New Invoice</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editId ? "Edit Invoice" : "Create Invoice"}</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2"><Label>Invoice # *</Label><Input value={form.invoice_number} onChange={e => setForm(p => ({ ...p, invoice_number: e.target.value }))} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2"><Label>Amount *</Label><Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} /></div>
                  <div className="grid gap-2"><Label>Tax</Label><Input type="number" value={form.tax} onChange={e => setForm(p => ({ ...p, tax: e.target.value }))} /></div>
                </div>
                <div className="grid gap-2"><Label>Client</Label><Select value={form.client_id} onValueChange={v => setForm(p => ({ ...p, client_id: v }))}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
                <div className="grid gap-2"><Label>Case</Label><Select value={form.case_id} onValueChange={v => setForm(p => ({ ...p, case_id: v }))}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{cases.map(c => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}</SelectContent></Select></div>
                <div className="grid gap-2"><Label>Due Date</Label><Input type="date" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} /></div>
                <div className="grid gap-2">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{["draft", "sent", "paid", "overdue", "cancelled"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2"><Label>Notes</Label><Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} /></div>
              </div>
              <Button onClick={() => saveMutation.mutate()} disabled={!form.invoice_number || !form.amount || saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : editId ? "Update Invoice" : "Create Invoice"}
              </Button>
            </DialogContent>
          </Dialog>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Invoice #</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Client</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Case</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Amount</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Total</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {showLoader ? (
                <tr><td colSpan={7} className="py-8 text-center"><PageLoader /></td></tr>
              ) : paginatedItems.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No invoices found</td></tr>
              ) : paginatedItems.map(inv => (
                <tr key={inv.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4 text-sm font-mono">{inv.invoice_number}</td>
                  <td className="py-3 px-4 text-sm">{(inv as any).clients?.name || "—"}</td>
                  <td className="py-3 px-4 text-sm">{(inv as any).cases?.title || "—"}</td>
                  <td className="py-3 px-4 text-sm text-right">${Number(inv.amount).toFixed(2)}</td>
                  <td className="py-3 px-4 text-sm text-right font-medium">${Number(inv.total).toFixed(2)}</td>
                  <td className="py-3 px-4"><Badge variant={statusColor(inv.status) as any}>{inv.status}</Badge></td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(inv)}><Pencil className="w-4 h-4 text-primary" /></Button>
                      <DeleteConfirm onConfirm={() => deleteMutation.mutate(inv.id)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TablePagination currentPage={currentPage} totalPages={totalPages} totalItems={totalItems} startIndex={startIndex} pageSize={10} onPrev={prevPage} onNext={nextPage} onGoTo={goToPage} />
      </div>
    </div>
  );
}
