import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import VendorsPage from './pages/VendorsPage';
import RFQsPage from './pages/RFQsPage';
import QuotationsPage from './pages/QuotationsPage';
import QuotationComparisonPage from './pages/QuotationComparisonPage';
import ApprovalsPage from './pages/ApprovalsPage';
import PurchaseOrdersPage from './pages/PurchaseOrdersPage';
import InvoicesListPage from './pages/InvoicesListPage';
import InvoicePage from './pages/InvoicePage';
import ActivityPage from './pages/ActivityPage';
import ReportsPage from './pages/ReportsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#000' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Protected — all roles */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/activity" element={<ProtectedRoute><ActivityPage /></ProtectedRoute>} />

          {/* Vendor Management */}
          <Route path="/vendors" element={<ProtectedRoute roles={['admin', 'procurement_officer', 'manager']}><VendorsPage /></ProtectedRoute>} />

          {/* RFQs */}
          <Route path="/rfqs" element={<ProtectedRoute><RFQsPage /></ProtectedRoute>} />
          <Route path="/rfqs/create" element={<ProtectedRoute roles={['admin', 'procurement_officer']}><RFQsPage /></ProtectedRoute>} />

          {/* Quotations */}
          <Route path="/quotations" element={<ProtectedRoute><QuotationsPage /></ProtectedRoute>} />
          <Route path="/quotations/compare/:rfqId" element={<ProtectedRoute><QuotationComparisonPage /></ProtectedRoute>} />

          {/* Approvals */}
          <Route path="/approvals" element={<ProtectedRoute roles={['admin', 'manager', 'procurement_officer']}><ApprovalsPage /></ProtectedRoute>} />

          {/* Purchase Orders */}
          <Route path="/purchase-orders" element={<ProtectedRoute><PurchaseOrdersPage /></ProtectedRoute>} />

          {/* Invoices */}
          <Route path="/invoices" element={<ProtectedRoute><InvoicesListPage /></ProtectedRoute>} />
          <Route path="/invoices/:id" element={<ProtectedRoute><InvoicePage /></ProtectedRoute>} />

          {/* Reports */}
          <Route path="/reports" element={<ProtectedRoute roles={['admin', 'procurement_officer', 'manager']}><ReportsPage /></ProtectedRoute>} />

          {/* 404 */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
