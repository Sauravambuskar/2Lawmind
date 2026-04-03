import { useState } from "react";
import { Eye, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const mockUsers = [
  { name: "César Jácome", email: "Cefewwereer181@Gmail.Com", phone: "9983453442", role: "Advocate" },
  { name: "123staff", email: "123staff@Gmail.Com", phone: "9876543210", role: "Staff" },
  { name: "Jessy", email: "Jessy@Gmail.Com", phone: "6767676700", role: "Advocate" },
  { name: "Mothosa", email: "Mothosa08@Gmail.Com", phone: "678337260", role: "Admin" },
  { name: "Prueba", email: "Pruebaa@Prueba.Com", phone: "5555555555", role: "Manager" },
  { name: "Advocat", email: "Advocate1@Yopmail.Com", phone: "312427825", role: "Advocate" },
  { name: "Manager", email: "Manager@Gmail.Com", phone: "3148737800", role: "Manager" },
  { name: "Attorney", email: "Attorney@Gmail.Com", phone: "3148737800", role: "Advocate" },
  { name: "Test", email: "Test@Testmail.Com", phone: "2345678901", role: "Manager" },
];

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const filtered = mockUsers.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Users" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Users" }]} />
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-end gap-3 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search..." className="pl-9 w-64" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Button><Plus className="w-4 h-4 mr-2" /> Add</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">User</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Email</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Phone Number</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Role</th>
                <th className="text-center py-3 px-4 text-sm font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user, i) => (
                <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="py-3 px-4 text-sm">{user.name}</td>
                  <td className="py-3 px-4 text-sm">{user.email}</td>
                  <td className="py-3 px-4 text-sm">{user.phone}</td>
                  <td className="py-3 px-4 text-sm">{user.role}</td>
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
