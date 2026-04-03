import { useState } from "react";
import { Eye, Plus, Search, Upload, CheckCircle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const mockClients = [
  { name: "Demo client", email: "demo@gmail.com", phone: "8888888888", city: "Madurai", state: "TamilNadu", country: "India" },
  { name: "Gajamugesh", email: "gajamugesh@gmail.com", phone: "9080186260", city: "Madurai", state: "Tamil Nadu", country: "India" },
  { name: "Nivetha", email: "nivetha.rabs@gmail.com", phone: "8797987987", city: "Madurai", state: "Tamilnadu", country: "India" },
  { name: "Test Client", email: "test123@gmail.com", phone: "9080188788", city: "Madurai", state: "Tamilnadu", country: "India" },
  { name: "Yader Rey", email: "yader.rey@gmail.com", phone: "7759728144", city: "la paz", state: "El Alto", country: "Bolivia" },
  { name: "Mothosa", email: "mothosa08@gmail.com", phone: "7678337260", city: "Polokwane", state: "Limpopo", country: "South Africa" },
];

export default function ClientsPage() {
  const [search, setSearch] = useState("");
  const filtered = mockClients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Client Details" breadcrumbs={[{ label: "Home", path: "/" }, { label: "Dashboard", path: "/" }, { label: "Client" }]} />
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-end gap-3 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search..." className="pl-9 w-64" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Button><Plus className="w-4 h-4 mr-2" /> Add</Button>
          <Button variant="secondary"><Upload className="w-4 h-4 mr-2" /> Bulk Upload</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">#</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Client Profile</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Phone</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">City</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">State</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Country</th>
                <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((client, i) => (
                <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4 text-sm">{i + 1}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                        {client.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-medium">{client.name}</span>
                          <CheckCircle className="w-3.5 h-3.5 text-stat-green" />
                        </div>
                        <span className="text-xs text-muted-foreground">{client.email}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm">{client.phone}</td>
                  <td className="py-3 px-4 text-sm">{client.city}</td>
                  <td className="py-3 px-4 text-sm">{client.state}</td>
                  <td className="py-3 px-4 text-sm">{client.country}</td>
                  <td className="py-3 px-4 text-center">
                    <Button variant="ghost" size="icon"><Eye className="w-4 h-4 text-primary" /></Button>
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
