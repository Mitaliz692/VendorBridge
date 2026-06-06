import { useState, useEffect } from 'react';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import { Activity, FileText, CheckCircle, FileCheck, Building2, MessageSquare, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const typeIcons = {
  rfq: <FileText size={18} />,
  approval: <CheckCircle size={18} />,
  invoice: <FileCheck size={18} />,
  po: <FileCheck size={18} />,
  vendor: <Building2 size={18} />,
  quotation: <MessageSquare size={18} />,
  auth: <User size={18} />,
};

export default function ActivityPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('all');
  const [total, setTotal] = useState(0);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/activity', { params: { type: type !== 'all' ? type : undefined, limit: 100 } });
      setLogs(res.data.logs);
      setTotal(res.data.total);
    } catch { }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLogs(); }, [type]);

  const FILTERS = [
    { key: 'all', label: 'All' },
    { key: 'rfq', label: 'RFQ' },
    { key: 'approval', label: 'Approvals' },
    { key: 'invoice', label: 'Invoices' },
    { key: 'vendor', label: 'Vendors' },
    { key: 'quotation', label: 'Quotations' },
  ];

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}><h2 style={{ fontSize: 18, fontWeight: 700 }}>Activity & Logs</h2><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Procurement audit trail — append-only</p></div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', background: 'var(--bg-elevated)', padding: '4px 12px', borderRadius: 100 }}>{total} entries</span>
        </div>

        <div className="page-content">
          <div className="filter-tabs" style={{ marginBottom: 24 }}>
            {FILTERS.map(f => (
              <div key={f.key} className={`filter-tab ${type === f.key ? 'active' : ''}`} onClick={() => setType(f.key)}>{f.label}</div>
            ))}
          </div>

          <div className="card">
            {loading ? (
              <div className="loading-center"><div className="spinner" /></div>
            ) : logs.length === 0 ? (
              <div className="empty-state"><Activity size={40} /><h3>No activity yet</h3><p>Procurement activity will appear here</p></div>
            ) : (
              <div className="activity-list">
                {logs.map(log => (
                  <div key={log._id} className="activity-item">
                    <div className={`activity-icon ${log.type}`}>{typeIcons[log.type] || <Activity size={18} />}</div>
                    <div style={{ flex: 1 }}>
                      <div className="activity-message">{log.message}</div>
                      <div className="activity-time">
                        {log.performedByName && <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{log.performedByName}</span>}
                        {log.performedByName && ' · '}
                        {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}
                        <span style={{ marginLeft: 8, color: 'var(--text-muted)', fontSize: 11 }}>{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                    <span className={`badge badge-${log.type === 'rfq' ? 'published' : log.type === 'approval' ? 'pending' : log.type === 'vendor' ? 'active' : 'paid'}`} style={{ fontSize: 10 }}>{log.type}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
