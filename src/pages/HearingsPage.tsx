import { useState } from "react";
import { useMinLoader } from "@/hooks/useMinLoader";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil, Download } from "lucide-react";
import { format } from "date-fns";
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
import { Textarea } from "@/components/ui/textarea";

const emptyForm = { case_id: "", hearing_date: "", court_name: "", judge_name: "", purpose: "", notes: "", status: "scheduled" };
const hearingStatuses = ["all", "scheduled", "completed", "postponed", "cancelled"];

const statusVariant = (s: string) => {
  switch (s) {
    case "scheduled": return "default";
    case "completed": return "secondary";
    case "postponed": return "outline";
    case "cancelled": return "destructive";
    default: return "secondary";
  }
};

export default function HearingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: hearings = [], isLoading } = useQuery({
    queryKey: ["hearings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("hearings").select("*, cases(title, case_number)").order("hearing_date", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: cases = [] } = useQuery({
    queryKey: ["cases"],
    queryFn: async () => {
      const { data } = await supabase.from("cases").select("id, title, case_number");
      return data || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = { ...form };
      if (editId) {
        const { error } = await supabase.from("hearings").update(payload).eq("id", editId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("hearings").insert({ ...payload, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hearings"] });
      closeDialog();
      toast.success(editId ? "Hearing updated" : "Hearing added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("hearings").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hearings"] });
      toast.success("Deleted");
    },
  });

  const closeDialog = () => { setOpen(false); setEditId(null); setForm(emptyForm); };
  const openEdit = (h: any) => {
    setEditId(h.id);
    setForm({
      case_id: h.case_id,
      hearing_date: h.hearing_date ? new Date(h.hearing_date).toISOString().slice(0, 16) : "",
      court_name: h.court_name || "",
      judge_name: h.judge_name || "",
      purpose: h.purpose || "",
      notes: h.notes || "",
      status: h.status,
    });
    setOpen(true);
  };

  const filtered = hearings
    .filter(h => (h.purpose || "").toLowerCase().includes(search.toLowerCase()) || (h.court_name || "").toLowerCase().includes(search.toLowerCase()) || ((h as any).cases?.case_number || "").toLowerCase().includes(search.toLowerCase()))
    .filter(h => statusFilter === "all" || h.status === statusFilter);

  const { paginatedItems, currentPage, totalPages, totalItems, startIndex, nextPage, prevPage, goToPage } = usePagination(filtered);

  const showLoader = useMinLoader(isLoading);
  if (showLoader) return <PageLoader />;

  return (
    <div>
      <PageHeader title="Hearings" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Hearings" }]} />
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-end gap-3 mb-6 flex-wrap">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Filter status" /></SelectTrigger>
            <SelectContent>{hearingStatuses.map(s => <SelectItem key={s} value={s}>{s === "all" ? "All Statuses" : s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => exportToCSV(filtered.map(h => ({ case: (h as any).cases?.case_number || "", date: h.hearing_date, court: h.court_name || "", judge: h.judge_name || "", purpose: h.purpose || "", status: h.status })), "hearings")}>
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search hearings..." className="pl-9 w-64" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Dialog open={open} onOpenChange={v => { if (!v) closeDialog(); else setOpen(true); }}>
            <DialogTrigger asChild>
              <Button onClick={() => { setEditId(null); setForm(emptyForm); }}><Plus className="w-4 h-4 mr-2" /> Add Hearing</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editId ? "Edit Hearing" : "Schedule Hearing"}</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Case *</Label>
                  <Select value={form.case_id} onValueChange={v => setForm(p => ({ ...p, case_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select case" /></SelectTrigger>
                    <SelectContent>{cases.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.case_number} — {c.title}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2"><Label>Hearing Date *</Label><Input type="datetime-local" value={form.hearing_date} onChange={e => setForm(p => ({ ...p, hearing_date: e.target.value }))} /></div>
                  <div className="grid gap-2">
                    <Label>Status</Label>
                    <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{["scheduled", "completed", "postponed", "cancelled"].map(s => <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2"><Label>Court Name</Label><Input value={form.court_name} onChange={e => setForm(p => ({ ...p, court_name: e.target.value }))} /></div>
                  <div className="grid gap-2"><Label>Judge Name</Label><Input value={form.judge_name} onChange={e => setForm(p => ({ ...p, judge_name: e.target.value }))} /></div>
                </div>
                <div className="grid gap-2"><Label>Purpose</Label><Input value={form.purpose} onChange={e => setForm(p => ({ ...p, purpose: e.target.value }))} /></div>
                <div className="grid gap-2"><Label>Notes</Label><Textarea rows={3} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} /></div>
              </div>
              <Button onClick={() => saveMutation.mutate()} disabled={!form.case_id || !form.hearing_date || saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : editId ? "Update" : "Schedule Hearing"}
              </Button>
            </DialogContent>
          </Dialog>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Case</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Date</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Court</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Judge</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Purpose</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No hearings found</td></tr>
              ) : paginatedItems.map(h => (
                <tr key={h.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4 text-sm font-medium">{(h as any).cases?.case_number || "—"}</td>
                  <td className="py-3 px-4 text-sm">{format(new Date(h.hearing_date), "PPp")}</td>
                  <td className="py-3 px-4 text-sm">{h.court_name || "—"}</td>
                  <td className="py-3 px-4 text-sm">{h.judge_name || "—"}</td>
                  <td className="py-3 px-4 text-sm">{h.purpose || "—"}</td>
                  <td className="py-3 px-4"><Badge variant={statusVariant(h.status)}>{h.status.charAt(0).toUpperCase() + h.status.slice(1)}</Badge></td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(h)}><Pencil className="w-4 h-4 text-primary" /></Button>
                      <DeleteConfirm onConfirm={() => deleteMutation.mutate(h.id)} />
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
