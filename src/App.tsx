import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/AuthContext";
import { ThemeProvider } from "@/hooks/useTheme";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import Dashboard from "./pages/Dashboard";
import UsersPage from "./pages/UsersPage";
import ClientsPage from "./pages/ClientsPage";
import ClientDetailPage from "./pages/ClientDetailPage";
import AdvocatesPage from "./pages/AdvocatesPage";
import AdvocateDetailPage from "./pages/AdvocateDetailPage";
import AdvicePage from "./pages/AdvicePage";
import CasesPage from "./pages/CasesPage";
import HearingsPage from "./pages/HearingsPage";
import EvidencePage from "./pages/EvidencePage";
import InvoicesPage from "./pages/InvoicesPage";
import DocumentsPage from "./pages/DocumentsPage";
import ExpensesPage from "./pages/ExpensesPage";
import ContactsPage from "./pages/ContactsPage";
import NotesPage from "./pages/NotesPage";
import MattersPage from "./pages/MattersPage";
import TagsPage from "./pages/TagsPage";
import ExpenseTypesPage from "./pages/ExpenseTypesPage";
import ReportsPage from "./pages/ReportsPage";
import ProfilePage from "./pages/ProfilePage";
import AuthPage from "./pages/AuthPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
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
              <Route path="/clients/:id" element={<ClientDetailPage />} />
              <Route path="/advocates" element={<AdvocatesPage />} />
              <Route path="/advocates/:id" element={<AdvocateDetailPage />} />
              <Route path="/advice" element={<AdvicePage />} />
              <Route path="/cases" element={<CasesPage />} />
              <Route path="/hearings" element={<HearingsPage />} />
              <Route path="/evidence" element={<EvidencePage />} />
              <Route path="/invoices" element={<InvoicesPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/contacts" element={<ContactsPage />} />
              <Route path="/notes" element={<NotesPage />} />
              <Route path="/setup/matters" element={<MattersPage />} />
              <Route path="/setup/tags" element={<TagsPage />} />
              <Route path="/setup/expense-types" element={<ExpenseTypesPage />} />
              <Route path="/setup/reports" element={<ReportsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
);

export default App;
