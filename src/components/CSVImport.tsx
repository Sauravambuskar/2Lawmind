import { useState, useRef } from "react";
import { Upload, FileUp, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface CSVImportProps {
  table: string;
  fields: string[];
  queryKey: string;
  label?: string;
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_"));
  return lines.slice(1).map(line => {
    const values = line.split(",").map(v => v.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = values[i] || ""; });
    return row;
  });
}

export function CSVImport({ table, fields, queryKey, label = "Import CSV" }: CSVImportProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ success: number; failed: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const rows = parseCSV(text);
      setPreview(rows.slice(0, 5));
      setResult(null);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file || !user) return;

    setImporting(true);
    const text = await file.text();
    const rows = parseCSV(text);

    let success = 0;
    let failed = 0;

    for (const row of rows) {
      const record: Record<string, string | null> = { user_id: user.id };
      fields.forEach(f => {
        record[f] = row[f] || row[f.replace(/_/g, " ")] || null;
      });

      // Skip rows without required first field
      if (!record[fields[0]]) { failed++; continue; }

      const { error } = await (supabase.from(table as any) as any).insert(record);
      if (error) failed++;
      else success++;
    }

    setResult({ success, failed });
    setImporting(false);
    queryClient.invalidateQueries({ queryKey: [queryKey] });
    if (success > 0) toast.success(`Imported ${success} records`);
    if (failed > 0) toast.error(`${failed} records failed`);
  };

  const reset = () => { setPreview([]); setResult(null); if (fileRef.current) fileRef.current.value = ""; };

  return (
    <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Upload className="w-4 h-4 mr-2" /> {label}</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Import from CSV</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Upload a CSV file with columns: <span className="font-mono text-xs">{fields.join(", ")}</span>
          </p>

          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
            <FileUp className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} className="hidden" id="csv-upload" />
            <label htmlFor="csv-upload" className="text-sm text-primary cursor-pointer hover:underline">Choose CSV file</label>
          </div>

          {preview.length > 0 && (
            <div className="overflow-x-auto">
              <p className="text-xs text-muted-foreground mb-2">Preview (first {preview.length} rows):</p>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border">
                    {Object.keys(preview[0]).slice(0, 5).map(k => (
                      <th key={k} className="text-left py-1 px-2 text-muted-foreground">{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, i) => (
                    <tr key={i} className="border-b border-border">
                      {Object.values(row).slice(0, 5).map((v, j) => (
                        <td key={j} className="py-1 px-2 truncate max-w-[120px]">{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {result && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              {result.failed === 0 ? <CheckCircle className="w-5 h-5 text-stat-green" /> : <AlertCircle className="w-5 h-5 text-stat-orange" />}
              <div className="text-sm">
                <span className="font-medium text-foreground">{result.success} imported</span>
                {result.failed > 0 && <span className="text-destructive ml-2">• {result.failed} failed</span>}
              </div>
            </div>
          )}

          <Button onClick={handleImport} disabled={preview.length === 0 || importing} className="w-full">
            {importing ? "Importing..." : `Import Records`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
