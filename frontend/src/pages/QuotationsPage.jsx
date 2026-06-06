import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { Plus, X, Send, FileText, Eye, Edit2, Package } from 'lucide-react';
import toast from 'react-hot-toast';

// ─── QuotationForm — OUTSIDE parent to avoid focus-loss on re-render ──────────
function QuotationForm({ form, setForm, rfqs, vendors, user, editing, onSubmit, onCancel }) {
  const subtotal = form.lineItems.reduce((s, li) => s + ((li.qty || 0) * (li.unitPrice || 0)), 0);
  const taxAmount = (subtotal * (form.taxPercent || 0)) / 100;
  const grandTotal = subtotal + taxAmount;

  // When RFQ is selected, auto-populate line items from that RFQ
  const handleRfqChange = (rfqId) => {
    const rfq = rfqs.find(r => r._id === rfqId);
    if (rfq && rfq.lineItems?.length > 0) {
      const prefilled = rfq.lineItems.map(li => ({
        item: li.item,
        qty: li.qty,
        unit: li.unit || 'NOS',
        unitPrice: 0,
        deliveryDays: 7,
      }));
      setForm(f => ({ ...f, rfqId, lineItems: prefilled }));
    } else {
      setForm(f => ({ ...f, rfqId }));
    }
  };

  const updateLI = (i, field, val) => {
    setForm(f => {
      const li = [...f.lineItems];
      li[i] = { ...li[i], [field]: parseFloat(val) || val };
      return { ...f, lineItems: li };
    });
  };

  const selectedRfq = rfqs.find(r => r._id === form.rfqId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* RFQ & Vendor selectors */}
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">RFQ <span className="required">*</span></label>
          <select className="form-control" value={form.rfqId}
            onChange={e => handleRfqChange(e.target.value)}
            required disabled={editing}>
            <option value="">Select RFQ</option>
            {rfqs.filter(r => r.status === 'published' || editing).map(r => (
              <option key={r._id} value={r._id}>{r.rfqNumber} — {r.title}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Vendor <span className="required">*</span></label>
          <select className="form-control" value={form.vendorId}
            onChange={e => setForm(f => ({ ...f, vendorId: e.target.value }))}
            required disabled={editing || user?.role === 'vendor'}>
            <option value="">Select Vendor</option>
            {vendors.map(v => <option key={v._id} value={v._id}>{v.companyName}</option>)}
          </select>
        </div>
      </div>

      {/* RFQ Info Banner */}
      {selectedRfq && (
        <div style={{ background: 'var(--accent-glow)', border: '1px solid var(--accent-border)', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <Package size={16} style={{ color: 'var(--accent)', marginTop: 1, flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)' }}>{selectedRfq.title}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Deadline: <strong>{selectedRfq.deadline ? new Date(selectedRfq.deadline).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</strong>
                {selectedRfq.description && <span style={{ marginLeft: 12 }}>• {selectedRfq.description}</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Line Items — pre-filled from RFQ, vendor enters price only ── */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h4 style={{ fontWeight: 700, fontSize: 14 }}>
            Quotation Items
            {selectedRfq && <span style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 500, marginLeft: 8 }}>— pre-filled from RFQ, enter your prices below</span>}
          </h4>
        </div>

        {/* Column headers */}
        <div style={{ display: 'grid', gridTemplateColumns: '32px 2fr 70px 60px 110px 100px 85px', gap: 8, marginBottom: 6, alignItems: 'center' }}>
          <span className="form-label">#</span>
          <span className="form-label">Item Description</span>
          <span className="form-label">Qty</span>
          <span className="form-label">Unit</span>
          <span className="form-label" style={{ color: 'var(--accent)' }}>Unit Price ₹ *</span>
          <span className="form-label">Total ₹</span>
          <span className="form-label" style={{ color: 'var(--accent)' }}>Del. Days *</span>
        </div>

        {form.lineItems.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', border: '2px dashed var(--border)', borderRadius: 8, color: 'var(--text-muted)', fontSize: 13 }}>
            Select an RFQ above — items will be auto-filled here
          </div>
        ) : (
          form.lineItems.map((li, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '32px 2fr 70px 60px 110px 100px 85px', gap: 8, marginBottom: 8, alignItems: 'center' }}>
              {/* Row number */}
              <span style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', fontWeight: 600 }}>{i + 1}</span>

              {/* Item name — read-only if pre-filled from RFQ, else editable */}
              <input
                className="form-control"
                placeholder="Item description"
                value={li.item}
                onChange={e => updateLI(i, 'item', e.target.value)}
                style={selectedRfq ? { background: 'var(--bg-primary)', color: 'var(--text-secondary)', cursor: 'default' } : {}}
                readOnly={!!selectedRfq}
              />

              {/* Quantity — read-only */}
              <input
                className="form-control"
                type="number" min={1}
                value={li.qty}
                onChange={e => updateLI(i, 'qty', e.target.value)}
                style={selectedRfq ? { background: 'var(--bg-primary)', color: 'var(--text-secondary)', cursor: 'default' } : {}}
                readOnly={!!selectedRfq}
              />

              {/* Unit — read-only */}
              <input
                className="form-control"
                value={li.unit || 'NOS'}
                readOnly
                style={{ background: 'var(--bg-primary)', color: 'var(--text-muted)', cursor: 'default', textAlign: 'center' }}
              />

              {/* Unit Price — VENDOR FILLS THIS */}
              <input
                className="form-control"
                type="number"
                min={0}
                step={0.01}
                placeholder="0.00"
                value={li.unitPrice || ''}
                onChange={e => updateLI(i, 'unitPrice', e.target.value)}
                style={{ border: '1px solid var(--accent-border)', background: 'var(--bg-surface)' }}
              />

              {/* Auto-calculated total */}
              <input
                className="form-control"
                value={`₹${((li.qty || 0) * (li.unitPrice || 0)).toLocaleString('en-IN')}`}
                readOnly
                style={{ background: 'var(--bg-primary)', color: 'var(--accent)', fontWeight: 700, cursor: 'default' }}
              />

              {/* Delivery Days — VENDOR FILLS THIS */}
              <input
                className="form-control"
                type="number"
                min={1}
                placeholder="7"
                value={li.deliveryDays || ''}
                onChange={e => updateLI(i, 'deliveryDays', e.target.value)}
                style={{ border: '1px solid var(--accent-border)', background: 'var(--bg-surface)' }}
              />
            </div>
          ))
        )}

        {/* Allow adding extra items manually only if no RFQ pre-fill */}
        {!selectedRfq && (
          <button className="btn btn-ghost btn-sm" type="button"
            onClick={() => setForm(f => ({ ...f, lineItems: [...f.lineItems, { item: '', qty: 1, unit: 'NOS', unitPrice: 0, deliveryDays: 7 }] }))}>
            <Plus size={14} /> Add Item
          </button>
        )}

        {/* Legend */}
        {selectedRfq && (
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8, display: 'flex', gap: 16 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, border: '1px solid var(--accent)', borderRadius: 2, display: 'inline-block' }} />
              Green bordered = your input required
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 2, display: 'inline-block' }} />
              Grey = pre-filled from RFQ (read-only)
            </span>
          </div>
        )}
      </div>

      {/* GST & Payment Terms */}
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Tax / GST %</label>
          <input className="form-control" type="number" min={0} max={100}
            value={form.taxPercent}
            onChange={e => setForm(f => ({ ...f, taxPercent: parseFloat(e.target.value) || 0 }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Payment Terms</label>
          <input className="form-control" placeholder="30 days net"
            value={form.paymentTerms}
            onChange={e => setForm(f => ({ ...f, paymentTerms: e.target.value }))} />
        </div>
      </div>

      {/* Totals Summary */}
      <div className="summary-card">
        <div className="summary-row">
          <span className="summary-key">Subtotal</span>
          <span className="summary-val">₹{subtotal.toLocaleString('en-IN')}</span>
        </div>
        <div className="summary-row">
          <span className="summary-key">GST ({form.taxPercent || 0}%)</span>
          <span className="summary-val">₹{taxAmount.toFixed(2)}</span>
        </div>
        <div className="summary-row">
          <span className="summary-key" style={{ fontWeight: 800 }}>Grand Total</span>
          <span className="summary-val" style={{ color: 'var(--accent)', fontSize: 18 }}>
            ₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      {/* Notes */}
      <div className="form-group">
        <label className="form-label">Notes / Terms</label>
        <textarea className="form-control" rows={3}
          placeholder="Delivery conditions, warranty, special terms..."
          value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn btn-ghost" type="button" onClick={onCancel}>Cancel</button>
        <button className="btn btn-secondary" type="button" onClick={() => onSubmit('draft')}>Save Draft</button>
        <button className="btn btn-primary" type="button" onClick={() => onSubmit('submitted')}>
          <Send size={15} /> Submit Quotation
        </button>
      </div>
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

const makeInitForm = (rfqIdParam) => ({
  rfqId: rfqIdParam || '',
  vendorId: '',
  lineItems: [],
  taxPercent: 18,
  notes: '',
  paymentTerms: '30 days net',
});

export default function QuotationsPage() {
  const [searchParams] = useSearchParams();
  const rfqIdParam = searchParams.get('rfqId');
  const { user } = useAuth();
  const navigate = useNavigate();

  const [quotations, setQuotations] = useState([]);
  const [rfqs, setRfqs] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(() => makeInitForm(rfqIdParam));
  const [vendorProfile, setVendorProfile] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [qRes, rRes, vRes] = await Promise.all([
        api.get('/quotations', { params: rfqIdParam ? { rfqId: rfqIdParam } : {} }),
        api.get('/rfqs'),
        api.get('/vendors'),
      ]);
      setQuotations(qRes.data.quotations);
      setRfqs(rRes.data.rfqs);
      setVendors(vRes.data.vendors);

      // If vendor, find their own vendor profile
      if (user?.role === 'vendor') {
        const myProfile = vRes.data.vendors.find(v => v.userId === user._id || v.email === user.email);
        if (myProfile) setVendorProfile(myProfile);
      }
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [rfqIdParam]);

  // Auto-open quotation modal when coming from RFQ page with rfqId param
  useEffect(() => {
    if (rfqIdParam && rfqs.length > 0 && !loading) {
      const rfq = rfqs.find(r => r._id === rfqIdParam);
      if (rfq) {
        const initForm = makeInitForm(rfqIdParam);
        // Pre-fill vendor if vendor user
        if (vendorProfile) initForm.vendorId = vendorProfile._id;
        // Pre-fill line items from RFQ
        if (rfq.lineItems?.length > 0) {
          initForm.lineItems = rfq.lineItems.map(li => ({
            item: li.item, qty: li.qty, unit: li.unit || 'NOS',
            unitPrice: 0, deliveryDays: 7,
          }));
        }
        setForm(initForm);
        setModal(true);
      }
    }
  }, [rfqIdParam, rfqs, loading, vendorProfile]);

  const handleSubmit = async (status, editing = false) => {
    try {
      const payload = { ...form, status };
      if (editing) {
        await api.put(`/quotations/${selected._id}`, payload);
        toast.success('Quotation updated!');
        setEditModal(false);
      } else {
        await api.post('/quotations', payload);
        toast.success(status === 'submitted' ? 'Quotation submitted successfully!' : 'Saved as draft!');
        setModal(false);
      }
      setForm(makeInitForm(rfqIdParam));
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save quotation');
    }
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {/* Navbar */}
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Quotations</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {user?.role === 'vendor' ? 'Your submitted quotations' : 'All vendor quotations'}
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => { setForm(makeInitForm(rfqIdParam)); setModal(true); }}>
            <Plus size={16} /> New Quotation
          </button>
        </div>

        <div className="page-content">
          {/* RFQ context banner */}
          {rfqIdParam && rfqs.find(r => r._id === rfqIdParam) && (() => {
            const rfq = rfqs.find(r => r._id === rfqIdParam);
            return (
              <div style={{ marginBottom: 16, padding: '12px 16px', background: 'var(--accent-glow)', border: '1px solid var(--accent-border)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>Viewing quotations for: </span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{rfq.rfqNumber} — {rfq.title}</span>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/quotations')}>View All</button>
              </div>
            );
          })()}

          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Quotation #</th><th>RFQ</th><th>Vendor</th>
                  <th>Items</th><th>Subtotal</th><th>GST%</th>
                  <th>Grand Total</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" /></td></tr>
                ) : quotations.length === 0 ? (
                  <tr><td colSpan={9}>
                    <div className="empty-state">
                      <FileText size={40} />
                      <h3>No quotations yet</h3>
                      <p>{user?.role === 'vendor' ? 'Submit your first quotation using the button above' : 'No quotations received yet'}</p>
                    </div>
                  </td></tr>
                ) : quotations.map(q => (
                  <tr key={q._id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>
                      {q._id.slice(-8).toUpperCase()}
                    </td>
                    <td style={{ fontSize: 13 }}>{q.rfqId?.rfqNumber || '—'}<br />
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{q.rfqId?.title}</span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{q.vendorId?.companyName || '—'}</td>
                    <td style={{ fontSize: 13 }}>{q.lineItems?.length || 0} items</td>
                    <td>₹{q.subtotal?.toLocaleString('en-IN')}</td>
                    <td>{q.taxPercent}%</td>
                    <td style={{ fontWeight: 700, color: 'var(--accent)' }}>₹{q.grandTotal?.toLocaleString('en-IN')}</td>
                    <td><span className={`badge badge-${q.status}`}>{q.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/quotations/compare/${q.rfqId?._id}`)}>
                          <Eye size={14} />
                        </button>
                        {q.status === 'draft' && (
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => {
                            setSelected(q);
                            const rfq = rfqs.find(r => r._id === (q.rfqId?._id || q.rfqId));
                            setForm({
                              rfqId: q.rfqId?._id || '',
                              vendorId: q.vendorId?._id || '',
                              lineItems: q.lineItems || (rfq?.lineItems?.map(li => ({ ...li, unitPrice: 0, deliveryDays: 7 })) || []),
                              taxPercent: q.taxPercent,
                              notes: q.notes,
                              paymentTerms: q.paymentTerms,
                            });
                            setEditModal(true);
                          }}>
                            <Edit2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* New Quotation Modal */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title="Submit Quotation" subtitle="Enter your pricing for the required items" size="xl">
        <QuotationForm
          form={form} setForm={setForm}
          rfqs={rfqs} vendors={vendors} user={user}
          editing={false}
          onSubmit={(status) => handleSubmit(status, false)}
          onCancel={() => setModal(false)}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Quotation" size="xl">
        <QuotationForm
          form={form} setForm={setForm}
          rfqs={rfqs} vendors={vendors} user={user}
          editing={true}
          onSubmit={(status) => handleSubmit(status, true)}
          onCancel={() => setEditModal(false)}
        />
      </Modal>
    </div>
  );
}
