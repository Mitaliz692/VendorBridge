import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, FileText, MessageSquare, CheckCircle,
  ShoppingCart, FileCheck, BarChart2, Activity, LogOut, Building2
} from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'procurement_officer', 'manager', 'vendor'] },
  { to: '/vendors', icon: Building2, label: 'Vendors', roles: ['admin', 'procurement_officer', 'manager'] },
  { to: '/rfqs', icon: FileText, label: "RFQ's", roles: ['admin', 'procurement_officer', 'vendor'] },
  { to: '/quotations', icon: MessageSquare, label: 'Quotations', roles: ['admin', 'procurement_officer', 'vendor', 'manager'] },
  { to: '/approvals', icon: CheckCircle, label: 'Approvals', roles: ['admin', 'manager', 'procurement_officer'] },
  { to: '/purchase-orders', icon: ShoppingCart, label: 'Purchase Orders', roles: ['admin', 'procurement_officer', 'vendor', 'manager'] },
  { to: '/invoices', icon: FileCheck, label: 'Invoices', roles: ['admin', 'procurement_officer', 'vendor', 'manager'] },
  { to: '/reports', icon: BarChart2, label: 'Reports', roles: ['admin', 'procurement_officer', 'manager'] },
  { to: '/activity', icon: Activity, label: 'Activity', roles: ['admin', 'procurement_officer', 'manager'] },
];

const roleLabel = {
  admin: 'Administrator',
  procurement_officer: 'Procurement Officer',
  manager: 'Manager / Approver',
  vendor: 'Vendor',
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleItems = navItems.filter(item => item.roles.includes(user?.role));
  const initials = user ? `${user.firstName?.[0]}${user.lastName?.[0]}`.toUpperCase() : 'VB';

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">VB</div>
        <span className="sidebar-logo-text">VendorBridge</span>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section-label">Navigation</span>
        {visibleItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user" onClick={handleLogout} title="Logout">
          <div className="sidebar-avatar">
            {user?.avatar ? <img src={`http://localhost:5000${user.avatar}`} alt="avatar" /> : initials}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.firstName} {user?.lastName}</div>
            <div className="sidebar-user-role">{roleLabel[user?.role] || user?.role}</div>
          </div>
          <LogOut size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
        </div>
      </div>
    </aside>
  );
}
