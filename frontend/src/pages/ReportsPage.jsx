import { useState, useEffect } from 'react';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, BarChart2, TrendingUp, Building2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#a78bfa', '#ec4899'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{label}</p>
      <p style={{ color: 'var(--accent)', fontWeight: 700 }}>₹{payload[0]?.value?.toLocaleString()}</p>
    </div>
  );
  return null;
};

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/summary', { params: { month, year } });
      setData(res.data.data);
    } catch { toast.error('Failed to load reports'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchReport(); }, [month, year]);

  const handleExport = async () => {
    try {
      const res = await api.get('/reports/export', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url; a.download = 'vendorbridge_report.csv'; a.click();
      URL.revokeObjectURL(url);
      toast.success('Report exported!');
    } catch { toast.error('Export failed'); }
  };

  const maxSpend = data?.spendByCategory?.length > 0 ? Math.max(...data.spendByCategory.map(c => c.total)) : 1;

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const YEARS = [2023, 2024, 2025, 2026];

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}><h2 style={{ fontSize: 18, fontWeight: 700 }}>Reports & Analytics</h2><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Procurement Insights — {MONTHS[month - 1]} {year}</p></div>
          <div style={{ display: 'flex', gap: 10 }}>
            <select className="form-control" style={{ width: 120, padding: '6px 10px', fontSize: 13 }} value={month} onChange={e => setMonth(parseInt(e.target.value))}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            <select className="form-control" style={{ width: 90, padding: '6px 10px', fontSize: 13 }} value={year} onChange={e => setYear(parseInt(e.target.value))}>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <button className="btn btn-secondary btn-sm" onClick={handleExport}><Download size={14} /> Export CSV</button>
          </div>
        </div>

        <div className="page-content">
          {/* KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 28 }}>
            <div className="stat-card green">
              <div className="stat-label">Total Spend</div>
              <div className="stat-value green">{loading ? '—' : `₹${((data?.totalSpend || 0) / 100000).toFixed(1)}L`}</div>
            </div>
            <div className="stat-card blue">
              <div className="stat-label">Active Vendors</div>
              <div className="stat-value blue">{loading ? '—' : data?.activeVendors}</div>
            </div>
            <div className="stat-card amber">
              <div className="stat-label">PO Fulfillment</div>
              <div className="stat-value amber">{loading ? '—' : `${data?.fulfillmentRate || 0}%`}</div>
            </div>
            <div className="stat-card red">
              <div className="stat-label">Overdue Invoices</div>
              <div className="stat-value red">{loading ? '—' : data?.overduePOs}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
            {/* Spend by Category */}
            <div className="card">
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 12, color: 'var(--text-muted)' }}>Spend By Category</h3>
              {loading ? <div className="loading-center"><div className="spinner" /></div> : data?.spendByCategory?.length === 0 ? (
                <div className="empty-state" style={{ padding: 20 }}><BarChart2 size={32} /><p>No data for this period</p></div>
              ) : (
                <div className="progress-bar-wrapper">
                  {(data?.spendByCategory || []).map((cat, i) => (
                    <div key={cat._id || i} className="progress-item">
                      <div className="progress-item-header">
                        <span className="progress-item-label">{cat._id || 'Uncategorized'}</span>
                        <span className="progress-item-value">₹{(cat.total / 100000).toFixed(1)}L</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${(cat.total / maxSpend) * 100}%`, background: COLORS[i % COLORS.length] }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Vendors */}
            <div className="card">
              <h3 style={{ fontSize: 12, fontWeight: 700, marginBottom: 20, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text-muted)' }}>Top Vendors By Spend</h3>
              <div className="table-wrapper">
                <table className="table">
                  <thead><tr><th>Vendor</th><th style={{ textAlign: 'right' }}>Spend (₹)</th><th style={{ textAlign: 'center' }}>POs</th></tr></thead>
                  <tbody>
                    {loading ? <tr><td colSpan={3} style={{ textAlign: 'center' }}><div className="spinner" /></td></tr>
                      : (data?.topVendors || []).length === 0 ? <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No data</td></tr>
                        : data.topVendors.map((v, i) => (
                          <tr key={v._id}>
                            <td style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i % COLORS.length], flexShrink: 0 }} />
                              {v.companyName}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 700 }}>₹{v.totalSpend?.toLocaleString()}</td>
                            <td style={{ textAlign: 'center' }}>{v.poCount}</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Monthly Trend */}
          <div className="card">
            <h3 style={{ fontSize: 12, fontWeight: 700, marginBottom: 20, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text-muted)' }}>Monthly Procurement Trend</h3>
            {loading ? <div className="loading-center"><div className="spinner" /></div> : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data?.monthlyTrend || []} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="total" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={60} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
