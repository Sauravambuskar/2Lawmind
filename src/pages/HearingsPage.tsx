import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Trash2 } from "lucide-react";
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

export default function HearingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ case_id: "", hearing_date: "", court_name: "", judge_name: "", purpose: "", notes: "" });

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
    queryFn: async () => { const { data } = await supabase.from("cases").select("id, title, case_number"); return data || []; },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("hearings").insert({ ...form, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hearings"] });
      setOpen(false);
      setForm({ case_id: "", hearing_date: "", court_name: "", judge_name: "", purpose: "", notes: "" });
      toast.success("Hearing added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("hearings").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["hearings"] }); toast.success("Deleted"); },
  });

  const filtered = hearings.filter(h => (h.purpose || "").toLowerCase().includes(search.toLowerCase()) || (h.court_name || "").toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="Hearings" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Hearings" }]} />
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-end gap-3 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search..." className="pl-9 w-64" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="w-4 h-4 mr-2" /> Add Hearing</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Schedule Hearing</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Case *</Label>
                  <Select value={form.case_id} onValueChange={v => setForm(p => ({ ...p, case_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select case" /></SelectTrigger>
                    <SelectContent>{cases.map(c => <SelectItem key={c.id} value={c.id}>{c.case_number} - {c.title}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2"><Label>Hearing Date *</Label><Input type="datetime-local" value={form.hearing_date} onChange={e => setForm(p => ({ ...p, hearing_date: e.target.value }))} /></div>
                <div className="grid gap-2"><Label>Court Name</Label><Input value={form.court_name} onChange={e => setForm(p => ({ ...p, court_name: e.target.value }))} /></div>
                <div className="grid gap-2"><Label>Judge Name</Label><Input value={form.judge_name} onChange={e => setForm(p => ({ ...p, judge_name: e.target.value }))} /></div>
                <div className="grid gap-2"><Label>Purpose</Label><Input value={form.purpose} onChange={e => setForm(p => ({ ...p, purpose: e.target.value }))} /></div>
                <div className="grid gap-2"><Label>Notes</Label><Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} /></div>
              </div>
              <Button onClick={() => addMutation.mutate()} disabled={!form.case_id || !form.hearing_date || addMutation.isPending}>
                {addMutation.isPending ? "Adding..." : "Schedule Hearing"}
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
              {isLoading ? (
                <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No hearings found</td></tr>
              ) : filtered.map(h => (
                <tr key={h.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4 text-sm font-medium">{(h as any).cases?.case_number || "—"}</td>
                  <td className="py-3 px-4 text-sm">{format(new Date(h.hearing_date), "PPp")}</td>
                  <td className="py-3 px-4 text-sm">{h.court_name || "—"}</td>
                  <td className="py-3 px-4 text-sm">{h.judge_name || "—"}</td>
                  <td className="py-3 px-4 text-sm">{h.purpose || "—"}</td>
                  <td className="py-3 px-4"><Badge variant={h.status === "scheduled" ? "default" : "secondary"}>{h.status}</Badge></td>
                  <td className="py-3 px-4 text-center">
                    <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(h.id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
