import { useState } from "react";
import { useMinLoader } from "@/hooks/useMinLoader";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Pencil } from "lucide-react";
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
import { FileUpload } from "@/components/FileUpload";
import { PageLoader } from "@/components/PageLoader";

const emptyForm = { case_id: "", title: "", description: "", evidence_type: "", file_url: "" };

export default function EvidencePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: evidence = [], isLoading } = useQuery({
    queryKey: ["evidence"],
    queryFn: async () => {
      const { data, error } = await supabase.from("evidence").select("*, cases(title, case_number)").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const showLoader = useMinLoader(isLoading);

  if (showLoader) return <PageLoader />;

  const { data: cases = [] } = useQuery({ queryKey: ["cases"], queryFn: async () => { const { data } = await supabase.from("cases").select("id, title, case_number"); return data || []; } });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editId) {
        const { error } = await supabase.from("evidence").update(form).eq("id", editId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("evidence").insert({ ...form, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["evidence"] });
      closeDialog();
      toast.success(editId ? "Evidence updated" : "Evidence added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("evidence").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["evidence"] }); toast.success("Deleted"); },
  });

  const closeDialog = () => { setOpen(false); setEditId(null); setForm(emptyForm); };
  const openEdit = (e: any) => { setEditId(e.id); setForm({ case_id: e.case_id, title: e.title, description: e.description || "", evidence_type: e.evidence_type || "", file_url: e.file_url || "" }); setOpen(true); };

  const filtered = evidence.filter(e => e.title.toLowerCase().includes(search.toLowerCase()));
  const { paginatedItems, currentPage, totalPages, totalItems, startIndex, nextPage, prevPage, goToPage } = usePagination(filtered);

  return (
    <div>
      <PageHeader title="Evidence" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Evidence" }]} />
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-end gap-3 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search..." className="pl-9 w-64" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Dialog open={open} onOpenChange={v => { if (!v) closeDialog(); else setOpen(true); }}>
            <DialogTrigger asChild><Button onClick={() => { setEditId(null); setForm(emptyForm); }}><Plus className="w-4 h-4 mr-2" /> Add Evidence</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editId ? "Edit Evidence" : "Add Evidence"}</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2"><Label>Case *</Label><Select value={form.case_id} onValueChange={v => setForm(p => ({ ...p, case_id: v }))}><SelectTrigger><SelectValue placeholder="Select case" /></SelectTrigger><SelectContent>{cases.map(c => <SelectItem key={c.id} value={c.id}>{c.case_number} - {c.title}</SelectItem>)}</SelectContent></Select></div>
                <div className="grid gap-2"><Label>Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} /></div>
                <div className="grid gap-2"><Label>Description</Label><Input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></div>
                <div className="grid gap-2"><Label>Type</Label><Input value={form.evidence_type} onChange={e => setForm(p => ({ ...p, evidence_type: e.target.value }))} placeholder="e.g. Document, Photo, Video" /></div>
                <div className="grid gap-2"><Label>File</Label><FileUpload value={form.file_url} onChange={url => setForm(p => ({ ...p, file_url: url }))} folder="evidence" /></div>
              </div>
              <Button onClick={() => saveMutation.mutate()} disabled={!form.case_id || !form.title || saveMutation.isPending}>{saveMutation.isPending ? "Saving..." : editId ? "Update" : "Add Evidence"}</Button>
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
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Type</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Date</th>
                <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {showLoader ? (
                <tr><td colSpan={6} className="py-8 text-center"><PageLoader /></td></tr>
              ) : paginatedItems.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No evidence found</td></tr>
              ) : paginatedItems.map((e, i) => (
                <tr key={e.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4 text-sm">{startIndex + i + 1}</td>
                  <td className="py-3 px-4 text-sm font-medium">{e.title}</td>
                  <td className="py-3 px-4 text-sm">{(e as any).cases?.case_number || "—"}</td>
                  <td className="py-3 px-4 text-sm">{e.evidence_type || "—"}</td>
                  <td className="py-3 px-4 text-sm">{e.submitted_date}</td>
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
