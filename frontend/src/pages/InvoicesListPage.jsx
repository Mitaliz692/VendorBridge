import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import { FileCheck, Search, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function InvoicesListPage() {
  const [pos, setPOs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/purchase-orders', { params: search ? { search } : {} })
      .then(r => { setPOs(r.data.purchaseOrders); setLoading(false); })
      .catch(() => { toast.error('Failed to load invoices'); setLoading(false); });
  }, [search]);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}><h2 style={{ fontSize: 18, fontWeight: 700 }}>Invoices</h2><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>All generated invoices from purchase orders</p></div>
        </div>
        <div className="page-content">
          <div className="search-bar" style={{ maxWidth: 400, marginBottom: 20 }}>
            <Search size={16} />
            <input placeholder="Search by PO number..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead><tr><th>PO Number</th><th>Vendor</th><th>Grand Total</th><th>Due Date</th><th>Payment Status</th><th>Action</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" /></td></tr>
                  : pos.length === 0 ? <tr><td colSpan={6}><div className="empty-state"><FileCheck size={40} /><h3>No invoices yet</h3></div></td></tr>
                    : pos.map(po => (
                      <tr key={po._id}>
                        <td style={{ fontWeight: 700, color: 'var(--accent)', fontFamily: 'monospace' }}>{po.poNumber}</td>
                        <td>{po.vendorId?.companyName || '—'}</td>
                        <td style={{ fontWeight: 700 }}>₹{po.grandTotal?.toLocaleString()}</td>
                        <td style={{ fontSize: 12 }}>{po.dueDate ? format(new Date(po.dueDate), 'dd MMM yyyy') : '—'}</td>
                        <td><span className={`badge badge-${po.paymentStatus}`}>{po.paymentStatus}</span></td>
                        <td><button className="btn btn-ghost btn-sm" onClick={() => navigate(`/invoices/${po._id}`)}><Eye size={14} /> View</button></td>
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
