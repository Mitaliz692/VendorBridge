import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import { Star, TrendingUp, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function QuotationComparisonPage() {
  const { rfqId } = useParams();
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState([]);
  const [rfq, setRfq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!rfqId) return;
    Promise.all([
      api.get(`/quotations/rfq/${rfqId}/compare`),
      api.get(`/rfqs/${rfqId}`),
    ]).then(([qRes, rRes]) => {
      setQuotations(qRes.data.quotations);
      setRfq(rRes.data.rfq);
      setLoading(false);
    }).catch(() => { toast.error('Failed to load comparison'); setLoading(false); });
  }, [rfqId]);

  const handleSelect = async (q) => {
    if (!confirm(`Select ${q.vendorId?.companyName} and initiate approval workflow?`)) return;
    setSubmitting(true);
    try {
      await api.post('/approvals', { rfqId, quotationId: q._id, vendorId: q.vendorId?._id });
      toast.success('Approval workflow initiated!');
      navigate('/approvals');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to initiate approval'); }
    finally { setSubmitting(false); }
  };

  const lowestTotal = quotations.length > 0 ? Math.min(...quotations.map(q => q.grandTotal)) : Infinity;

  const criteria = [
    { key: 'grandTotal', label: 'Grand Total (₹)', render: (q) => `₹${q.grandTotal?.toLocaleString()}` },
    { key: 'taxPercent', label: 'GST %', render: (q) => `${q.taxPercent}%` },
    { key: 'delivery', label: 'Delivery (days)', render: (q) => {
      const max = Math.max(...q.lineItems.map(li => li.deliveryDays || 0));
      return `${max} days`;
    }},
    { key: 'rating', label: 'Vendor Rating', render: (q) => (
      <span style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}>
        <Star size={13} style={{ color: 'var(--warning)', fill: 'var(--warning)' }} />
        {q.vendorId?.rating || 0}/5
      </span>
    )},
    { key: 'paymentTerms', label: 'Payment Terms', render: (q) => q.paymentTerms || '—' },
    { key: 'notes', label: 'Notes', render: (q) => <span style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block', maxWidth: 150 }}>{q.notes || '—'}</span> },
  ];

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Quotation Comparison</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {rfq ? `RFQ: ${rfq.title} — ${quotations.length} quotation(s) received` : 'Loading...'}
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>← Back</button>
        </div>

        <div className="page-content">
          {loading ? (
            <div className="loading-center"><div className="spinner spinner-lg" /></div>
          ) : quotations.length === 0 ? (
            <div className="empty-state">
              <TrendingUp size={48} />
              <h3>No Quotations Yet</h3>
              <p>No vendors have submitted quotations for this RFQ yet.</p>
            </div>
          ) : (
            <div className="card">
              <div style={{ overflowX: 'auto' }}>
                <table className="comparison-table">
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', minWidth: 140 }}>Criteria</th>
                      {quotations.map(q => (
                        <th key={q._id} className={q.grandTotal === lowestTotal ? 'comparison-lowest' : ''}
                          style={{ minWidth: 160, position: 'relative' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                            {q.grandTotal === lowestTotal && <span style={{ fontSize: 10, background: 'var(--accent)', color: '#000', padding: '1px 6px', borderRadius: 100, fontWeight: 700 }}>LOWEST</span>}
                          </div>
                          {q.vendorId?.companyName}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {criteria.map(c => (
                      <tr key={c.key}>
                        <td style={{ textAlign: 'left', background: 'var(--bg-elevated)', fontWeight: 600, fontSize: 13 }}>{c.label}</td>
                        {quotations.map(q => (
                          <td key={q._id} className={q.grandTotal === lowestTotal ? 'comparison-lowest' : ''}>
                            {c.render(q)}
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr>
                      <td style={{ textAlign: 'left', background: 'var(--bg-elevated)', fontWeight: 700 }}>Action</td>
                      {quotations.map(q => (
                        <td key={q._id} className={q.grandTotal === lowestTotal ? 'comparison-lowest' : ''}>
                          <button
                            className={`btn ${q.grandTotal === lowestTotal ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                            onClick={() => handleSelect(q)} disabled={submitting}>
                            <CheckCircle size={14} />
                            {q.grandTotal === lowestTotal ? 'Select & Approve' : 'Select'}
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <p style={{ fontSize: 12, color: 'var(--accent)', marginTop: 12, fontStyle: 'italic' }}>
                ✦ Green = lowest price. Selecting a vendor initiates the approval workflow.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
