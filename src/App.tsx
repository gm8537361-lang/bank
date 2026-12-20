import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BankProvider, useBank } from './context/BankContext';
import { AppLayout } from './layouts/AppLayout';
import { ToastContainer } from './components/ToastContainer';
import { ConfirmDialog } from './components/Modal';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { BankProfilePage } from './pages/BankProfilePage';
import { CustomersPage } from './pages/CustomersPage';
import { AccountsPage } from './pages/AccountsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { CashManagementPage } from './pages/CashManagementPage';
import { LoansPage } from './pages/LoansPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { ReportsPage } from './pages/ReportsPage';
import { ThemeStudioPage } from './pages/ThemeStudioPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';

function ProtectedShell({ children }: { children: React.ReactNode }) {
  const { loading, session } = useBank();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--idrisi-bg)] text-sm text-slate-500">
        Loading IDRISI Bank Studio...
      </div>
    );
  }
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  return <AppLayout>{children}</AppLayout>;
}

function AppRoutes() {
  const { session, loading } = useBank();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--idrisi-bg)] text-sm text-slate-500">
        Loading IDRISI Bank Studio...
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={session ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route path="/" element={<ProtectedShell><DashboardPage /></ProtectedShell>} />
      <Route path="/bank-profile" element={<ProtectedShell><BankProfilePage /></ProtectedShell>} />
      <Route path="/customers" element={<ProtectedShell><CustomersPage /></ProtectedShell>} />
      <Route path="/accounts" element={<ProtectedShell><AccountsPage /></ProtectedShell>} />
      <Route path="/transactions" element={<ProtectedShell><TransactionsPage /></ProtectedShell>} />
      <Route path="/cash" element={<ProtectedShell><CashManagementPage /></ProtectedShell>} />
      <Route path="/loans" element={<ProtectedShell><LoansPage /></ProtectedShell>} />
      <Route path="/employees" element={<ProtectedShell><EmployeesPage /></ProtectedShell>} />
      <Route path="/reports" element={<ProtectedShell><ReportsPage /></ProtectedShell>} />
      <Route path="/theme-studio" element={<ProtectedShell><ThemeStudioPage /></ProtectedShell>} />
      <Route path="/notifications" element={<ProtectedShell><NotificationsPage /></ProtectedShell>} />
      <Route path="/users" element={<ProtectedShell><UserManagementPage /></ProtectedShell>} />
      <Route path="/audit-logs" element={<ProtectedShell><AuditLogsPage /></ProtectedShell>} />
      <Route path="/settings" element={<ProtectedShell><SettingsPage /></ProtectedShell>} />
      <Route path="/about" element={<ProtectedShell><AboutPage /></ProtectedShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BankProvider>
      <BrowserRouter>
        <AppRoutes />
        <ToastContainer />
        <ConfirmDialog />
      </BrowserRouter>
    </BankProvider>
  );
}
