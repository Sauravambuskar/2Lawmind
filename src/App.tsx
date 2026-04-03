import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import Dashboard from "./pages/Dashboard";
import UsersPage from "./pages/UsersPage";
import ClientsPage from "./pages/ClientsPage";
import PlaceholderPage from "./pages/PlaceholderPage";
import AuthPage from "./pages/AuthPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Dashboard />} />
              <Route path="/staff/users" element={<UsersPage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/advocates" element={<PlaceholderPage title="Advocates" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Advocates" }]} />} />
              <Route path="/advice" element={<PlaceholderPage title="Advice" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Advice" }]} />} />
              <Route path="/cases" element={<PlaceholderPage title="Cases" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Cases" }]} />} />
              <Route path="/hearings" element={<PlaceholderPage title="Hearings" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Hearings" }]} />} />
              <Route path="/evidence" element={<PlaceholderPage title="Evidence" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Evidence" }]} />} />
              <Route path="/invoices" element={<PlaceholderPage title="Invoices" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Invoices" }]} />} />
              <Route path="/documents" element={<PlaceholderPage title="Documents" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Documents" }]} />} />
              <Route path="/expenses" element={<PlaceholderPage title="Expenses" breadcrumbs={[{ label: "Dashboard", path: "/" }, { label: "Expenses" }]} />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
