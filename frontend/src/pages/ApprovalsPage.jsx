import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { CheckCircle, XCircle, Clock, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function ApprovalsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [acting, setActing] = useState(false);

  const fetchApprovals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/approvals');
      setApprovals(res.data.approvals);
    } catch { toast.error('Failed to load approvals'); }
    finally { setLoading(false); }
  };

  const fetchDetail = async (id) => {
    try {
      const res = await api.get(`/approvals/${id}`);
      setDetail(res.data.approval);
    } catch { toast.error('Failed to load detail'); }
  };

  useEffect(() => { fetchApprovals(); }, []);
  useEffect(() => { if (selected) fetchDetail(selected._id); }, [selected]);

  const handleAction = async (action) => {
    setActing(true);
    try {
      await api.put(`/approvals/${selected._id}/action`, { action, remarks });
      toast.success(action === 'approve' ? 'Approved successfully!' : 'Rejected.');
      setSelected(null); setDetail(null); setRemarks('');
      fetchApprovals();
      if (action === 'approve') navigate('/purchase-orders');
    } catch (err) { toast.error(err.response?.data?.message || 'Action failed'); }
    finally { setActing(false); }
  };

  const STEPS_LABELS = ['Submitted', 'L1 Review', 'L2 Approval', 'Generate PO'];

  const statusIcon = (s) => {
    if (s === 'approved') return <CheckCircle size={20} />;
    if (s === 'rejected') return <XCircle size={20} />;
    return <Clock size={20} />;
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}><h2 style={{ fontSize: 18, fontWeight: 700 }}>Approvals</h2><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Procurement approval workflows</p></div>
        </div>

        <div className="page-content">
          {selected && detail ? (
            <div className="slide-up">
              {/* Back btn */}
              <button className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }} onClick={() => { setSelected(null); setDetail(null); }}>← Back to List</button>

              <div style={{ display: 'flex', gap: 24 }}>
                <div style={{ flex: 1 }}>
                  <div className="card" style={{ marginBottom: 20 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Approval Workflow</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>
                      RFQ: {detail.rfqId?.title} — Vendor: {detail.vendorId?.companyName} — ₹{detail.quotationId?.grandTotal?.toLocaleString()}
                    </p>
                    {/* Stepper */}
                    <div className="stepper" style={{ marginBottom: 24 }}>
                      {STEPS_LABELS.map((s, i) => {
                        const isDone = i === 0 || (detail.overallStatus === 'approved' && i <= STEPS_LABELS.length - 1);
                        const isActive = i === detail.currentStep + 1;
                        return (
                          <div key={s} className={`stepper-step ${isDone ? 'completed' : isActive ? 'active' : ''}`}>
                            <div className="stepper-circle">{isDone ? '✓' : i + 1}</div>
                            <span className="stepper-label">{s}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Approval Chain */}
                    <h4 style={{ fontWeight: 700, marginBottom: 12, fontSize: 14 }}>Approval Chain</h4>
                    <div className="approval-chain">
                      {detail.approvalChain?.map((step, i) => (
                        <div key={i} className="approval-step">
                          <div className={`approval-step-icon ${step.status}`}>{statusIcon(step.status)}</div>
                          <div className="approval-step-info">
                            <div className="approval-step-name">
                              {step.approverRole === 'manager' ? '👔 Manager Approval' : '🔐 Admin Approval'}
                              {step.actedBy && (
                                <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginLeft: 8 }}>
                                  — acted by {step.approverName}
                                </span>
                              )}
                            </div>
                            <div className="approval-step-meta">
                              {step.status === 'approved'
                                ? `Approved ${step.actionAt ? format(new Date(step.actionAt), 'dd MMM yyyy, h:mm a') : ''}`
                                : step.status === 'rejected'
                                ? `Rejected: ${step.remarks || 'no reason given'}`
                                : i === 0
                                ? 'Awaiting any Manager to approve'
                                : 'Awaiting any Admin to approve (after manager approval)'}
                            </div>
                            {step.remarks && step.status === 'approved' && (
                              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, fontStyle: 'italic' }}>"{step.remarks}"</div>
                            )}
                          </div>
                          <span className={`badge badge-${step.status}`}>{step.status}</span>
                        </div>
                      ))}
                    </div>

                    {/* Remarks & Actions */}
                    {detail.overallStatus === 'pending' && (user?.role === 'manager' || user?.role === 'admin') && (
                      <div style={{ marginTop: 20 }}>
                        <div className="form-group" style={{ marginBottom: 12 }}>
                          <label className="form-label">Approval Remarks</label>
                          <textarea className="form-control" rows={3} placeholder="Add your comments or conditions..." value={remarks} onChange={e => setRemarks(e.target.value)} />
                        </div>
                        <div style={{ display: 'flex', gap: 12 }}>
                          <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => handleAction('approve')} disabled={acting}>
                            <CheckCircle size={16} /> Approve
                          </button>
                          <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => handleAction('reject')} disabled={acting}>
                            <XCircle size={16} /> Reject
                          </button>
                        </div>
                      </div>
                    )}
                    {detail.overallStatus !== 'pending' && (
                      <div style={{ marginTop: 16, padding: '12px 16px', background: detail.overallStatus === 'approved' ? 'var(--success-light)' : 'var(--danger-light)', borderRadius: 8, border: `1px solid ${detail.overallStatus === 'approved' ? 'var(--accent-border)' : 'rgba(239,68,68,0.3)'}` }}>
                        <span style={{ fontWeight: 700, color: detail.overallStatus === 'approved' ? 'var(--accent)' : 'var(--danger)' }}>
                          {detail.overallStatus === 'approved' ? '✓ Approved — Purchase Order Generated' : '✗ Rejected'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quotation Summary */}
                <div style={{ width: 280 }}>
                  <div className="card">
                    <h4 style={{ fontWeight: 700, marginBottom: 16, fontSize: 14 }}>Quotation Summary</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {[
                        ['Vendor', detail.vendorId?.companyName],
                        ['Total', `₹${detail.quotationId?.grandTotal?.toLocaleString()}`],
                        ['GST', `${detail.quotationId?.taxPercent}%`],
                        ['Rating', `${detail.vendorId?.rating || 0}/5`],
                        ['Address', detail.vendorId?.address || '—'],
                      ].map(([k, v]) => (
                        <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{k}</span>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{v}</span>
                        </div>
                      ))}
                    </div>
                    {detail.overallStatus === 'approved' && (
                      <button className="btn btn-primary btn-sm" style={{ width: '100%', marginTop: 16 }} onClick={() => navigate('/purchase-orders')}>
                        <ShoppingCart size={14} /> View PO
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead><tr><th>RFQ</th><th>Vendor</th><th>Amount</th><th>Overall Status</th><th>Steps</th><th>Created</th><th>Action</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" /></td></tr>
                    : approvals.length === 0 ? <tr><td colSpan={7}><div className="empty-state"><CheckCircle size={40} /><h3>No approvals yet</h3><p>Approvals will appear after selecting a quotation</p></div></td></tr>
                      : approvals.map(a => (
                        <tr key={a._id} style={{ cursor: 'pointer' }} onClick={() => setSelected(a)}>
                          <td style={{ fontWeight: 600 }}>{a.rfqId?.title || '—'}</td>
                          <td>{a.vendorId?.companyName || '—'}</td>
                          <td style={{ fontWeight: 700, color: 'var(--accent)' }}>₹{a.quotationId?.grandTotal?.toLocaleString() || '—'}</td>
                          <td><span className={`badge badge-${a.overallStatus}`}>{a.overallStatus}</span></td>
                          <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {a.approvalChain?.filter(s => s.status === 'approved').length}/{a.approvalChain?.length} approved
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{a.createdAt ? format(new Date(a.createdAt), 'dd MMM yyyy') : '—'}</td>
                          <td><button className="btn btn-ghost btn-sm">View →</button></td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
