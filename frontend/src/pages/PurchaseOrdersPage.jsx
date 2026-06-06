import { useState, useEffect } from 'react';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import { ShoppingCart, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function PurchaseOrdersPage() {
  const [pos, setPOs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchPOs = async () => {
    setLoading(true);
    try {
      const params = { ...(statusFilter !== 'all' && { status: statusFilter }), ...(search && { search }) };
      const res = await api.get('/purchase-orders', { params });
      setPOs(res.data.purchaseOrders);
    } catch { toast.error('Failed to load purchase orders'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchPOs(); }, [statusFilter, search]);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}><h2 style={{ fontSize: 18, fontWeight: 700 }}>Purchase Orders</h2><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>All auto-generated purchase orders</p></div>
        </div>
        <div className="page-content">
          <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
            <div className="search-bar" style={{ maxWidth: 400 }}>
              <Search size={16} />
              <input placeholder="Search by PO number..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="filter-tabs" style={{ marginBottom: 20 }}>
            {['all', 'pending', 'paid'].map(s => (
              <div key={s} className={`filter-tab ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>{s}</div>
            ))}
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead><tr><th>PO Number</th><th>Vendor</th><th>RFQ</th><th>Grand Total</th><th>PO Date</th><th>Due Date</th><th>Payment Status</th><th>Actions</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" /></td></tr>
                  : pos.length === 0 ? <tr><td colSpan={8}><div className="empty-state"><ShoppingCart size={40} /><h3>No purchase orders</h3><p>POs are auto-generated after approvals</p></div></td></tr>
                    : pos.map(po => (
                      <tr key={po._id}>
                        <td style={{ fontWeight: 700, color: 'var(--accent)', fontFamily: 'monospace' }}>{po.poNumber}</td>
                        <td style={{ fontWeight: 600 }}>{po.vendorId?.companyName || '—'}</td>
                        <td style={{ fontSize: 12 }}>{po.rfqId?.title || '—'}</td>
                        <td style={{ fontWeight: 700 }}>₹{po.grandTotal?.toLocaleString()}</td>
                        <td style={{ fontSize: 12 }}>{po.poDate ? format(new Date(po.poDate), 'dd MMM yyyy') : '—'}</td>
                        <td style={{ fontSize: 12 }}>{po.dueDate ? format(new Date(po.dueDate), 'dd MMM yyyy') : '—'}</td>
                        <td><span className={`badge badge-${po.paymentStatus}`}>{po.paymentStatus}</span></td>
                        <td>
                          <a href={`/invoices/${po._id}`} className="btn btn-ghost btn-sm">View Invoice →</a>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
