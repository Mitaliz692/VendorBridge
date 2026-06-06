import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import {
  FileText, CheckCircle, ShoppingCart, AlertTriangle, Plus,
  Building2, FileCheck, ArrowRight, TrendingUp, Package, Trophy, XCircle, Clock
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Sidebar from '../components/Sidebar';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{label}</p>
        <p style={{ color: 'var(--accent)', fontWeight: 700 }}>₹{payload[0].value.toLocaleString()}</p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isVendor = user?.role === 'vendor';
  const isManager = user?.role === 'manager';

  const [stats, setStats] = useState({
    activeRFQs: 0, completedRFQs: 0, pendingApprovals: 0,
    posThisMonth: 0, totalPOs: 0, overdueInvoices: 0,
    totalSpend: 0, recentPOs: [], spendingTrend: [],
  });
  const [vendorStats, setVendorStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isVendor) {
      api.get('/reports/vendor-dashboard')
        .then(res => { setVendorStats(res.data.data); setLoading(false); })
        .catch(() => setLoading(false));
    } else {
      api.get('/reports/dashboard')
        .then(res => { setStats(res.data.data); setLoading(false); })
        .catch(() => setLoading(false));
    }
  }, [isVendor]);

  // ── Role-aware stat cards ─────────────────────────────────────────────────
  const statCards = isVendor
    ? [
        { label: 'Active RFQs', value: stats.activeRFQs, color: 'green', icon: <FileText size={40} /> },
        { label: 'POs (This Month)', value: stats.posThisMonth, color: 'blue', icon: <ShoppingCart size={40} /> },
        { label: 'Completed RFQs', value: stats.completedRFQs, color: 'amber', icon: <CheckCircle size={40} /> },
        { label: 'Total POs', value: stats.totalPOs, color: 'blue', icon: <Package size={40} /> },
      ]
    : isManager
    ? [
        { label: 'Pending Approvals', value: stats.pendingApprovals, color: 'amber', icon: <CheckCircle size={40} /> },
        { label: 'Active RFQs', value: stats.activeRFQs, color: 'green', icon: <FileText size={40} /> },
        { label: 'Completed RFQs', value: stats.completedRFQs, color: 'blue', icon: <TrendingUp size={40} /> },
        { label: 'POs This Month', value: stats.posThisMonth, color: 'blue', icon: <ShoppingCart size={40} /> },
      ]
    : [
        { label: "Active RFQ's", value: stats.activeRFQs, color: 'green', icon: <FileText size={40} /> },
        { label: 'Pending Approvals', value: stats.pendingApprovals, color: 'amber', icon: <CheckCircle size={40} /> },
        { label: 'Completed RFQs', value: stats.completedRFQs, color: 'blue', icon: <TrendingUp size={40} /> },
        { label: 'Overdue Invoices', value: stats.overdueInvoices, color: 'red', icon: <AlertTriangle size={40} /> },
      ];

  // ── Role-aware quick actions ───────────────────────────────────────────────
  const quickActions = isVendor
    ? [
        { label: 'View RFQs', icon: <FileText size={16} />, path: '/rfqs' },
        { label: 'My Quotations', icon: <FileCheck size={16} />, path: '/quotations' },
        { label: 'View POs', icon: <ShoppingCart size={16} />, path: '/purchase-orders' },
      ]
    : isManager
    ? [
        { label: 'Pending Approvals', icon: <CheckCircle size={16} />, path: '/approvals', highlight: stats.pendingApprovals > 0 },
        { label: 'View RFQs', icon: <FileText size={16} />, path: '/rfqs' },
        { label: 'View POs', icon: <ShoppingCart size={16} />, path: '/purchase-orders' },
      ]
    : [
        { label: 'New RFQ', icon: <Plus size={16} />, path: '/rfqs', highlight: true },
        { label: 'Add Vendor', icon: <Building2 size={16} />, path: '/vendors' },
        { label: 'View Invoices', icon: <FileCheck size={16} />, path: '/purchase-orders' },
        { label: 'View Approvals', icon: <CheckCircle size={16} />, path: '/approvals' },
      ];

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Dashboard</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Welcome back, {user?.firstName} — {
                isVendor ? 'Vendor Portal' :
                isManager ? 'Approver View' :
                "Today's Overview"
              }
            </p>
          </div>
          {!isVendor && !isManager && (
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/rfqs')}>
              <Plus size={14} /> New RFQ
            </button>
          )}
          {isManager && stats.pendingApprovals > 0 && (
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/approvals')}>
              <CheckCircle size={14} /> {stats.pendingApprovals} Pending Approval{stats.pendingApprovals > 1 ? 's' : ''}
            </button>
          )}
        </div>

        <div className="page-content">

          {/* ── VENDOR DASHBOARD ─────────────────────────────────────── */}
          {isVendor ? (
            loading ? <div className="loading-center"><div className="spinner spinner-lg" /></div> : (
              <div className="slide-up">

                {/* Status banners */}
                {(vendorStats?.awarded || 0) > 0 && (
                  <div style={{ marginBottom: 16, padding: '14px 20px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.4)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Trophy size={20} style={{ color: '#22c55e', flexShrink: 0 }} />
                    <div>
                      <span style={{ fontWeight: 700, fontSize: 14, color: '#22c55e' }}>🎉 Congratulations! You have {vendorStats.awarded} awarded PO{vendorStats.awarded > 1 ? 's' : ''}</span>
                      <span style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 8 }}>— Your quotation was selected and a Purchase Order has been issued.</span>
                    </div>
                    <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={() => navigate('/purchase-orders')}>View POs <ArrowRight size={13} /></button>
                  </div>
                )}
                {(vendorStats?.notSelected || 0) > 0 && (
                  <div style={{ marginBottom: 16, padding: '14px 20px', background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
                    <XCircle size={20} style={{ color: 'var(--danger)', flexShrink: 0 }} />
                    <div>
                      <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--danger)' }}>{vendorStats.notSelected} quotation{vendorStats.notSelected > 1 ? 's' : ''} not selected</span>
                      <span style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 8 }}>— Another vendor was chosen. You will receive an email with details.</span>
                    </div>
                  </div>
                )}
                {(vendorStats?.activeBids || 0) > 0 && (
                  <div style={{ marginBottom: 16, padding: '14px 20px', background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Clock size={20} style={{ color: 'var(--warning)', flexShrink: 0 }} />
                    <div>
                      <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--warning)' }}>{vendorStats.activeBids} active bid{vendorStats.activeBids > 1 ? 's' : ''} pending review</span>
                      <span style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 8 }}>— Your quotations are awaiting procurement decision.</span>
                    </div>
                  </div>
                )}

                {/* Vendor KPI cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 28 }}>
                  <div className="stat-card green">
                    <div className="stat-icon" style={{ color: 'var(--accent)' }}><Trophy size={40} /></div>
                    <div className="stat-label">Awarded POs</div>
                    <div className="stat-value green">{vendorStats?.awarded || 0}</div>
                  </div>
                  <div className="stat-card amber">
                    <div className="stat-icon" style={{ color: 'var(--warning)' }}><Clock size={40} /></div>
                    <div className="stat-label">Active Bids</div>
                    <div className="stat-value amber">{vendorStats?.activeBids || 0}</div>
                  </div>
                  <div className="stat-card red">
                    <div className="stat-icon" style={{ color: 'var(--danger)' }}><XCircle size={40} /></div>
                    <div className="stat-label">Not Selected</div>
                    <div className="stat-value red">{vendorStats?.notSelected || 0}</div>
                  </div>
                  <div className="stat-card blue">
                    <div className="stat-icon" style={{ color: 'var(--info)' }}><Package size={40} /></div>
                    <div className="stat-label">Total POs</div>
                    <div className="stat-value blue">{vendorStats?.totalPOs || 0}</div>
                  </div>
                </div>

                {/* Total earned */}
                <div style={{ marginBottom: 24, padding: '16px 24px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Total Earned (All Awarded POs)</div>
                    <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent)' }}>
                      ₹{(vendorStats?.totalEarned || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <TrendingUp size={40} style={{ color: 'var(--accent)', opacity: 0.3 }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                  {/* Won RFQs */}
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 6 }}><Trophy size={16} /> Awarded Quotations</h3>
                      <button className="btn btn-ghost btn-sm" onClick={() => navigate('/purchase-orders')}>View POs <ArrowRight size={13} /></button>
                    </div>
                    <div className="table-wrapper">
                      <table className="table">
                        <thead><tr><th>RFQ</th><th>Category</th><th>Status</th></tr></thead>
                        <tbody>
                          {(vendorStats?.recentAwarded || []).length === 0
                            ? <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No awarded quotations yet</td></tr>
                            : vendorStats.recentAwarded.map(q => (
                              <tr key={q._id}>
                                <td style={{ fontWeight: 600 }}>{q.rfqId?.title || '—'}</td>
                                <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{q.rfqId?.category || '—'}</td>
                                <td><span className="badge badge-approved">🏆 Awarded</span></td>
                              </tr>
                            ))
                          }
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Not Selected */}
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 6 }}><XCircle size={16} /> Not Selected</h3>
                      <button className="btn btn-ghost btn-sm" onClick={() => navigate('/quotations')}>View All <ArrowRight size={13} /></button>
                    </div>
                    <div className="table-wrapper">
                      <table className="table">
                        <thead><tr><th>RFQ</th><th>Status</th></tr></thead>
                        <tbody>
                          {(vendorStats?.recentLost || []).length === 0
                            ? <tr><td colSpan={2} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No lost quotations</td></tr>
                            : vendorStats.recentLost.map(q => (
                              <tr key={q._id}>
                                <td style={{ fontWeight: 600 }}>{q.rfqId?.title || '—'}</td>
                                <td><span className="badge badge-rejected">Not Selected</span></td>
                              </tr>
                            ))
                          }
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Quick actions for vendor */}
                <div className="card" style={{ marginTop: 24 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Quick Actions</h3>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <button className="btn btn-primary" onClick={() => navigate('/rfqs')}><FileText size={16} /> View RFQs</button>
                    <button className="btn btn-secondary" onClick={() => navigate('/quotations')}><FileCheck size={16} /> My Quotations</button>
                    <button className="btn btn-secondary" onClick={() => navigate('/purchase-orders')}><ShoppingCart size={16} /> Purchase Orders</button>
                  </div>
                </div>
              </div>
            )

          ) : (
            /* ── PROCUREMENT / MANAGER / ADMIN DASHBOARD ───────────────── */
            <>
              {/* Completion banner */}
              {stats.completedRFQs > 0 && (
                <div style={{ marginBottom: 20, padding: '14px 20px', background: 'var(--accent-glow)', border: '1px solid var(--accent-border)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <CheckCircle size={20} style={{ color: 'var(--accent)' }} />
                    <div>
                      <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--accent)' }}>
                        {stats.completedRFQs} RFQ{stats.completedRFQs > 1 ? 's' : ''} Completed
                      </span>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)', marginLeft: 8 }}>
                        — Purchase Orders generated & emailed to all parties
                      </span>
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => navigate('/purchase-orders')}>
                    View POs <ArrowRight size={13} />
                  </button>
                </div>
              )}

              {/* KPI Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 28 }}>
                {(isManager
                  ? [
                      { label: 'Pending Approvals', value: stats.pendingApprovals, color: 'amber', icon: <CheckCircle size={40} /> },
                      { label: 'Active RFQs', value: stats.activeRFQs, color: 'green', icon: <FileText size={40} /> },
                      { label: 'Completed RFQs', value: stats.completedRFQs, color: 'blue', icon: <TrendingUp size={40} /> },
                      { label: 'POs This Month', value: stats.posThisMonth, color: 'blue', icon: <ShoppingCart size={40} /> },
                    ]
                  : [
                      { label: "Active RFQ's", value: stats.activeRFQs, color: 'green', icon: <FileText size={40} /> },
                      { label: 'Pending Approvals', value: stats.pendingApprovals, color: 'amber', icon: <CheckCircle size={40} /> },
                      { label: 'Completed RFQs', value: stats.completedRFQs, color: 'blue', icon: <TrendingUp size={40} /> },
                      { label: 'Overdue Invoices', value: stats.overdueInvoices, color: 'red', icon: <AlertTriangle size={40} /> },
                    ]
                ).map(card => (
                  <div key={card.label} className={`stat-card ${card.color}`}>
                    <div className="stat-icon" style={{ color: `var(--${card.color === 'green' ? 'accent' : card.color === 'amber' ? 'warning' : card.color === 'red' ? 'danger' : 'info'})` }}>
                      {card.icon}
                    </div>
                    <div className="stat-label">{card.label}</div>
                    <div className={`stat-value ${card.color}`}>{loading ? '—' : card.value}</div>
                  </div>
                ))}
              </div>

              {/* Total Spend */}
              <div style={{ marginBottom: 24, padding: '16px 24px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 }}>Total Procurement Spend (All Time)</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent)' }}>
                    ₹{loading ? '—' : (stats.totalSpend || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
                <TrendingUp size={40} style={{ color: 'var(--accent)', opacity: 0.3 }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 24, marginBottom: 28 }}>
                {/* Recent POs */}
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700 }}>Recent Purchase Orders</h3>
                    <button className="btn btn-ghost btn-sm" onClick={() => navigate('/purchase-orders')}>View All <ArrowRight size={14} /></button>
                  </div>
                  <div className="table-wrapper">
                    <table className="table">
                      <thead><tr><th>PO #</th><th>RFQ</th><th>Vendor</th><th>Amount</th><th>Status</th></tr></thead>
                      <tbody>
                        {stats.recentPOs.length === 0
                          ? <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No purchase orders yet</td></tr>
                          : stats.recentPOs.map(po => (
                            <tr key={po._id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/invoices/${po._id}`)}>
                              <td style={{ fontWeight: 700, color: 'var(--accent)', fontFamily: 'monospace', fontSize: 12 }}>{po.poNumber}</td>
                              <td style={{ fontSize: 12 }}>
                                <div style={{ fontWeight: 600 }}>{po.rfqId?.title || '—'}</div>
                                {po.rfqId?.category && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{po.rfqId.category}</span>}
                              </td>
                              <td>{po.vendorId?.companyName || '—'}</td>
                              <td style={{ fontWeight: 600 }}>₹{po.grandTotal?.toLocaleString()}</td>
                              <td><span className={`badge badge-${po.paymentStatus}`}>{po.paymentStatus}</span></td>
                            </tr>
                          ))
                        }
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Spending Trend */}
                <div className="card">
                  <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Spending Trends — Last 6 Months</h3>
                  {loading ? <div className="loading-center"><div className="spinner" /></div> : (
                    <ResponsiveContainer width="100%" height={220}>
                      <AreaChart data={stats.spendingTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area type="monotone" dataKey="total" stroke="#22c55e" strokeWidth={2} fill="url(#spendGrad)" dot={{ fill: '#22c55e', strokeWidth: 2, r: 4 }} activeDot={{ r: 6, fill: '#22c55e' }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="card">
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Quick Actions</h3>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {isManager ? (
                    <>
                      <button className="btn btn-primary" style={{ position: 'relative' }} onClick={() => navigate('/approvals')}>
                        <CheckCircle size={16} /> Pending Approvals
                        {stats.pendingApprovals > 0 && <span style={{ position: 'absolute', top: -6, right: -6, background: 'var(--danger)', color: '#fff', borderRadius: '50%', width: 18, height: 18, fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{stats.pendingApprovals}</span>}
                      </button>
                      <button className="btn btn-secondary" onClick={() => navigate('/rfqs')}><FileText size={16} /> View RFQs</button>
                      <button className="btn btn-secondary" onClick={() => navigate('/purchase-orders')}><ShoppingCart size={16} /> View POs</button>
                    </>
                  ) : (
                    <>
                      <button className="btn btn-primary" onClick={() => navigate('/rfqs')}><Plus size={16} /> New RFQ</button>
                      <button className="btn btn-secondary" onClick={() => navigate('/vendors')}><Building2 size={16} /> Add Vendor</button>
                      <button className="btn btn-secondary" onClick={() => navigate('/purchase-orders')}><FileCheck size={16} /> View Invoices</button>
                      <button className="btn btn-secondary" onClick={() => navigate('/approvals')}><CheckCircle size={16} /> View Approvals</button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

