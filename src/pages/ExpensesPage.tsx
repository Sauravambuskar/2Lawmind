import { useState } from "react";
import { useMinLoader } from "@/hooks/useMinLoader";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Download } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { usePagination } from "@/hooks/usePagination";
import { TablePagination } from "@/components/TablePagination";
import { DeleteConfirm } from "@/components/DeleteConfirm";
import { exportToCSV } from "@/lib/export";
import { FileUpload } from "@/components/FileUpload";
import { PageLoader } from "@/components/PageLoader";

const emptyForm = { title: "", description: "", amount: "", category: "", case_id: "", expense_date: "", receipt_url: "" };

export default function ExpensesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ["expenses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("expenses").select("*, cases(title, case_number)").order("expense_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const showLoader = useMinLoader(isLoading);

  if (showLoader) return <PageLoader />;

  const { data: cases = [] } = useQuery({ queryKey: ["cases"], queryFn: async () => { const { data } = await supabase.from("cases").select("id, title, case_number"); return data || []; } });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: form.title, description: form.description,
        amount: parseFloat(form.amount) || 0, category: form.category,
        case_id: form.case_id || null, receipt_url: form.receipt_url || null,
        expense_date: form.expense_date || new Date().toISOString().split("T")[0],
      };
      if (editId) {
        const { error } = await supabase.from("expenses").update(payload).eq("id", editId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("expenses").insert({ ...payload, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      closeDialog();
      toast.success(editId ? "Expense updated" : "Expense added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("expenses").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["expenses"] }); toast.success("Deleted"); },
  });

  const closeDialog = () => { setOpen(false); setEditId(null); setForm(emptyForm); };
  const openEdit = (e: any) => {
    setEditId(e.id);
    setForm({ title: e.title, description: e.description || "", amount: String(e.amount), category: e.category || "", case_id: e.case_id || "", expense_date: e.expense_date || "", receipt_url: e.receipt_url || "" });
    setOpen(true);
  };

  const filtered = expenses.filter(e => e.title.toLowerCase().includes(search.toLowerCase()));
  const totalExpenses = filtered.reduce((sum, e) => sum + Number(e.amount), 0);
  const { paginatedItems, currentPage, totalPages, totalItems, startIndex, nextPage, prevPage, goToPage } = usePagination(filtered);

  return (
    <div>
      <PageHeader title="Expenses" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Expenses" }]} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-card border border-border rounded-xl p-5">
          <p className="text-sm text-muted-foreground">Total Expenses</p>
          <p className="text-2xl font-bold text-foreground">${totalExpenses.toFixed(2)}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <p className="text-sm text-muted-foreground">Total Records</p>
          <p className="text-2xl font-bold text-foreground">{filtered.length}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-5">
          <p className="text-sm text-muted-foreground">Average</p>
          <p className="text-2xl font-bold text-foreground">${filtered.length ? (totalExpenses / filtered.length).toFixed(2) : "0.00"}</p>
        </div>
      </div>
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-end gap-3 mb-6">
          <Button variant="outline" size="sm" onClick={() => exportToCSV(filtered.map(e => ({ title: e.title, category: e.category || "", amount: e.amount, date: e.expense_date, case: (e as any).cases?.case_number || "" })), "expenses")}>
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search..." className="pl-9 w-64" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Dialog open={open} onOpenChange={v => { if (!v) closeDialog(); else setOpen(true); }}>
            <DialogTrigger asChild>
              <Button onClick={() => { setEditId(null); setForm(emptyForm); }}><Plus className="w-4 h-4 mr-2" /> Add Expense</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editId ? "Edit Expense" : "Add Expense"}</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2"><Label>Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} /></div>
                <div className="grid gap-2"><Label>Description</Label><Input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2"><Label>Amount *</Label><Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} /></div>
                  <div className="grid gap-2"><Label>Date</Label><Input type="date" value={form.expense_date} onChange={e => setForm(p => ({ ...p, expense_date: e.target.value }))} /></div>
                </div>
                <div className="grid gap-2"><Label>Category</Label><Input value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} placeholder="e.g. Travel, Filing, Legal" /></div>
                <div className="grid gap-2"><Label>Case</Label><Select value={form.case_id} onValueChange={v => setForm(p => ({ ...p, case_id: v }))}><SelectTrigger><SelectValue placeholder="Select case" /></SelectTrigger><SelectContent>{cases.map(c => <SelectItem key={c.id} value={c.id}>{c.case_number} - {c.title}</SelectItem>)}</SelectContent></Select></div>
                <div className="grid gap-2"><Label>Receipt</Label><FileUpload value={form.receipt_url} onChange={url => setForm(p => ({ ...p, receipt_url: url }))} folder="receipts" /></div>
              </div>
              <Button onClick={() => saveMutation.mutate()} disabled={!form.title || !form.amount || saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : editId ? "Update Expense" : "Add Expense"}
              </Button>
            </DialogContent>
          </Dialog>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">#</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Title</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Case</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Category</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Amount</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Date</th>
                <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {showLoader ? (
                <tr><td colSpan={7} className="py-8 text-center"><PageLoader /></td></tr>
              ) : paginatedItems.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No expenses found</td></tr>
              ) : paginatedItems.map((e, i) => (
                <tr key={e.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4 text-sm">{startIndex + i + 1}</td>
                  <td className="py-3 px-4 text-sm font-medium">{e.title}</td>
                  <td className="py-3 px-4 text-sm">{(e as any).cases?.case_number || "—"}</td>
                  <td className="py-3 px-4 text-sm">{e.category || "—"}</td>
                  <td className="py-3 px-4 text-sm text-right font-medium">${Number(e.amount).toFixed(2)}</td>
                  <td className="py-3 px-4 text-sm">{e.expense_date}</td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(e)}><Pencil className="w-4 h-4 text-primary" /></Button>
                      <DeleteConfirm onConfirm={() => deleteMutation.mutate(e.id)} />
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
