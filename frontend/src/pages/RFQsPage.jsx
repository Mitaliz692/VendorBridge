import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { Plus, Search, FileText, Eye, Send, Trash2, Upload, X, ChevronDown, ChevronRight, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const STEPS = ['Basic Info', 'Line Items & Vendors', 'Attachments'];

export default function RFQsPage() {
  const { user } = useAuth();
  const isVendor = user?.role === 'vendor';

  const [view, setView] = useState('list');
  const [rfqs, setRfqs] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [attachments, setAttachments] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [expandedRfq, setExpandedRfq] = useState(null); // which RFQ row is expanded
  const [viewModal, setViewModal] = useState(false);
  const [selectedRfq, setSelectedRfq] = useState(null);
  const fileRef = useRef();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '', category: '', deadline: '', description: '',
    lineItems: [{ item: '', qty: 1, unit: 'NOS' }],
    assignedVendors: [],
  });
  const [allVendors, setAllVendors] = useState([]);

  const fetchRFQs = async () => {
    setLoading(true);
    try {
      const params = {
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(search && { search }),
      };
      const res = await api.get('/rfqs', { params });
      setRfqs(res.data.rfqs);
    } catch { toast.error('Failed to load RFQs'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchRFQs(); }, [statusFilter, search]);
  useEffect(() => {
    if (!isVendor) {
      api.get('/vendors', { params: { status: 'active' } }).then(r => setAllVendors(r.data.vendors)).catch(() => {});
    }
  }, []);

  const addLineItem = () => setForm(f => ({ ...f, lineItems: [...f.lineItems, { item: '', qty: 1, unit: 'NOS' }] }));
  const removeLineItem = (i) => setForm(f => ({ ...f, lineItems: f.lineItems.filter((_, idx) => idx !== i) }));
  const updateLineItem = (i, field, val) => setForm(f => {
    const items = [...f.lineItems]; items[i] = { ...items[i], [field]: val }; return { ...f, lineItems: items };
  });

  const addVendor = (v) => {
    if (!form.assignedVendors.find(av => av._id === v._id))
      setForm(f => ({ ...f, assignedVendors: [...f.assignedVendors, v] }));
  };
  const removeVendor = (id) => setForm(f => ({ ...f, assignedVendors: f.assignedVendors.filter(v => v._id !== id) }));

  const handleSubmit = async (status) => {
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('category', form.category);
      fd.append('deadline', form.deadline);
      fd.append('description', form.description);
      fd.append('lineItems', JSON.stringify(form.lineItems));
      fd.append('assignedVendors', JSON.stringify(form.assignedVendors.map(v => v._id)));
      fd.append('status', status);
      attachments.forEach(f => fd.append('attachments', f));

      const res = await api.post('/rfqs', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (status === 'published') {
        await api.post(`/rfqs/${res.data.rfq._id}/send`);
        toast.success('RFQ created and sent to vendors!');
      } else {
        toast.success('RFQ saved as draft!');
      }
      setView('list'); setStep(0);
      setForm({ title: '', category: '', deadline: '', description: '', lineItems: [{ item: '', qty: 1, unit: 'NOS' }], assignedVendors: [] });
      setAttachments([]);
      fetchRFQs();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to create RFQ'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this RFQ?')) return;
    try { await api.delete(`/rfqs/${id}`); toast.success('RFQ deleted'); fetchRFQs(); }
    catch { toast.error('Failed to delete'); }
  };

  const toggleExpand = (id) => setExpandedRfq(prev => prev === id ? null : id);
  const openView = (rfq) => { setSelectedRfq(rfq); setViewModal(true); };

  // ── Create RFQ view ────────────────────────────────────────────────────────
  if (view === 'create') {
    return (
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
            <div style={{ flex: 1 }}><h2 style={{ fontSize: 18, fontWeight: 700 }}>Create RFQ</h2><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>New Request for Quotation</p></div>
            <button className="btn btn-ghost btn-sm" onClick={() => setView('list')}>← Back to List</button>
          </div>
          <div className="page-content">
            <div className="stepper">
              {STEPS.map((s, i) => (
                <div key={s} className={`stepper-step ${i < step ? 'completed' : i === step ? 'active' : ''}`}>
                  <div className="stepper-circle">{i < step ? '✓' : i + 1}</div>
                  <span className="stepper-label">{s}</span>
                </div>
              ))}
            </div>

            <div className="card">
              {step === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">RFQ Title <span className="required">*</span></label>
                    <input className="form-control" placeholder="Office Furniture Procurement Q2" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select className="form-control" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                        <option value="">Select category</option>
                        {['IT', 'Furniture', 'Logistics', 'Constructions', 'Stationery', 'Electronics', 'Other'].map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Deadline <span className="required">*</span></label>
                      <input className="form-control" type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-control" rows={4} placeholder="Describe the procurement requirements..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                  </div>
                </div>
              )}

              {step === 1 && (
                <div style={{ display: 'flex', gap: 32 }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ marginBottom: 12, fontWeight: 700 }}>Line Items</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 80px 1fr 40px', gap: 8, marginBottom: 8 }}>
                      <span className="form-label">Item Description</span><span className="form-label">Qty</span><span className="form-label">Unit</span><span />
                    </div>
                    {form.lineItems.map((li, i) => (
                      <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 80px 1fr 40px', gap: 8, marginBottom: 8 }}>
                        <input className="form-control" placeholder="e.g. Ergonomic Chair" value={li.item} onChange={e => updateLineItem(i, 'item', e.target.value)} />
                        <input className="form-control" type="number" min={1} value={li.qty} onChange={e => updateLineItem(i, 'qty', e.target.value)} />
                        <select className="form-control" value={li.unit} onChange={e => updateLineItem(i, 'unit', e.target.value)}>
                          {['NOS', 'KG', 'MTR', 'LTR', 'BOX', 'SET', 'UNIT'].map(u => <option key={u} value={u}>{u}</option>)}
                        </select>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => removeLineItem(i)} type="button"><X size={14} /></button>
                      </div>
                    ))}
                    <button className="btn btn-ghost btn-sm" onClick={addLineItem} type="button"><Plus size={14} /> Add Line Item</button>
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ marginBottom: 12, fontWeight: 700 }}>Assign Vendors</h4>
                    <div className="vendor-chips">
                      {form.assignedVendors.map(v => (
                        <div key={v._id} className="vendor-chip">
                          {v.companyName}
                          <button onClick={() => removeVendor(v._id)}><X size={12} /></button>
                        </div>
                      ))}
                    </div>
                    <select className="form-control" onChange={e => { const v = allVendors.find(av => av._id === e.target.value); if (v) addVendor(v); e.target.value = ''; }}>
                      <option value="">+ Add vendor</option>
                      {allVendors.filter(v => !form.assignedVendors.find(av => av._id === v._id)).map(v => (
                        <option key={v._id} value={v._id}>{v.companyName}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h4 style={{ marginBottom: 16, fontWeight: 700 }}>Attachments</h4>
                  <div className={`file-drop ${dragging ? 'dragging' : ''}`}
                    onDragOver={e => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={e => { e.preventDefault(); setDragging(false); setAttachments(p => [...p, ...Array.from(e.dataTransfer.files)]); }}
                    onClick={() => fileRef.current?.click()}>
                    <Upload size={32} style={{ color: 'var(--accent)', margin: '0 auto' }} />
                    <p>Drag & drop files or click to upload</p>
                    <span>PDF, DOC, XLSX, Images (max 10MB each)</span>
                  </div>
                  <input ref={fileRef} type="file" multiple style={{ display: 'none' }} onChange={e => setAttachments(p => [...p, ...Array.from(e.target.files)])} />
                  {attachments.length > 0 && (
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {attachments.map((f, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: 'var(--bg-elevated)', borderRadius: 8, border: '1px solid var(--border)' }}>
                          <FileText size={16} style={{ color: 'var(--accent)' }} />
                          <span style={{ flex: 1, fontSize: 13 }}>{f.name}</span>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{(f.size / 1024).toFixed(0)} KB</span>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setAttachments(p => p.filter((_, j) => j !== i))}><X size={14} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
                <div>{step > 0 && <button className="btn btn-ghost" onClick={() => setStep(step - 1)}>← Previous</button>}</div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {step < STEPS.length - 1 ? (
                    <button className="btn btn-primary" onClick={() => setStep(step + 1)} disabled={step === 0 && (!form.title || !form.deadline)}>Next →</button>
                  ) : (
                    <>
                      <button className="btn btn-ghost" onClick={() => handleSubmit('draft')}><FileText size={16} /> Save as Draft</button>
                      <button className="btn btn-primary" onClick={() => handleSubmit('published')}><Send size={16} /> Save & Send to Vendors</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ── List view ──────────────────────────────────────────────────────────────
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>RFQ's</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {isVendor ? 'RFQs assigned to you — click a row to view items and submit quotation' : 'Request for Quotations'}
            </p>
          </div>
          {!isVendor && (
            <button className="btn btn-primary" onClick={() => { setStep(0); setView('create'); }}>
              <Plus size={16} /> Create RFQ
            </button>
          )}
        </div>

        <div className="page-content">
          <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
            <div className="search-bar" style={{ maxWidth: 400 }}>
              <Search size={16} />
              <input placeholder="Search RFQs..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="filter-tabs" style={{ marginBottom: 20 }}>
            {['all', 'draft', 'published', 'closed'].map(s => (
              <div key={s} className={`filter-tab ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>{s}</div>
            ))}
          </div>

          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 32 }} />
                  <th>RFQ #</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Deadline</th>
                  <th>Items</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" /></td></tr>
                ) : rfqs.length === 0 ? (
                  <tr><td colSpan={8}><div className="empty-state"><FileText size={40} /><h3>No RFQs found</h3><p>{isVendor ? 'No RFQs have been assigned to you yet' : 'Create your first RFQ'}</p></div></td></tr>
                ) : rfqs.map(r => (
                  <React.Fragment key={r._id}>
                    <tr
                      style={{ cursor: 'pointer', background: expandedRfq === r._id ? 'var(--bg-elevated)' : '' }}
                      onClick={() => toggleExpand(r._id)}>
                      <td onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => toggleExpand(r._id)}
                          style={{ color: expandedRfq === r._id ? 'var(--accent)' : 'var(--text-muted)' }}>
                          {expandedRfq === r._id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--accent)', fontFamily: 'monospace', fontSize: 12 }}>{r.rfqNumber}</td>
                      <td style={{ fontWeight: 600 }}>{r.title}</td>
                      <td><span style={{ background: 'var(--bg-hover)', padding: '2px 10px', borderRadius: 100, fontSize: 12 }}>{r.category || '—'}</span></td>
                      <td style={{ fontSize: 13 }}>{r.deadline ? format(new Date(r.deadline), 'dd MMM yyyy') : '—'}</td>
                      <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Package size={13} style={{ color: 'var(--accent)' }} />
                          {r.lineItems?.length || 0} item{r.lineItems?.length !== 1 ? 's' : ''}
                        </span>
                      </td>
                      <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {isVendor ? (
                            <button className="btn btn-primary btn-sm"
                              onClick={() => navigate(`/quotations?rfqId=${r._id}`)}
                              title="Submit Quotation">
                              <Send size={13} /> Submit Quote
                            </button>
                          ) : (
                            <>
                              <button className="btn btn-ghost btn-sm btn-icon" onClick={() => navigate(`/quotations?rfqId=${r._id}`)} title="View Quotations"><Eye size={14} /></button>
                              {r.status === 'draft' && (
                                <button className="btn btn-primary btn-sm" onClick={async () => { await api.post(`/rfqs/${r._id}/send`); toast.success('Sent!'); fetchRFQs(); }}>
                                  <Send size={14} />
                                </button>
                              )}
                              <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(r._id)}><Trash2 size={14} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* Expanded line items row */}
                    {expandedRfq === r._id && (
                      <tr key={`${r._id}-items`}>
                        <td colSpan={8} style={{ padding: 0, background: 'var(--bg-elevated)', borderBottom: '2px solid var(--accent-border)' }}>
                          <div style={{ padding: '16px 24px' }}>
                            {r.description && (
                              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12, fontStyle: 'italic' }}>
                                📋 {r.description}
                              </p>
                            )}
                            <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
                              Required Items
                            </div>
                            {!r.lineItems || r.lineItems.length === 0 ? (
                              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No line items specified</p>
                            ) : (
                              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                  <tr>
                                    {['#', 'Item Description', 'Quantity', 'Unit'].map(h => (
                                      <th key={h} style={{ textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8, padding: '6px 12px', borderBottom: '1px solid var(--border)' }}>{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {r.lineItems.map((li, idx) => (
                                    <tr key={idx}>
                                      <td style={{ padding: '8px 12px', fontSize: 13, color: 'var(--text-muted)', width: 40 }}>{idx + 1}</td>
                                      <td style={{ padding: '8px 12px', fontSize: 14, fontWeight: 600 }}>{li.item}</td>
                                      <td style={{ padding: '8px 12px', fontSize: 14 }}>{li.qty}</td>
                                      <td style={{ padding: '8px 12px' }}>
                                        <span style={{ background: 'var(--bg-hover)', padding: '2px 8px', borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{li.unit}</span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                            {isVendor && r.status === 'published' && (
                              <div style={{ marginTop: 16 }}>
                                <button className="btn btn-primary"
                                  onClick={() => navigate(`/quotations?rfqId=${r._id}`)}>
                                  <Send size={15} /> Submit Quotation for this RFQ
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* View Detail Modal */}
      <Modal isOpen={viewModal} onClose={() => setViewModal(false)} title={selectedRfq?.title} subtitle={selectedRfq?.rfqNumber}>
        {selectedRfq && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {selectedRfq.lineItems?.map((li, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 600 }}>{li.item}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{li.qty} {li.unit}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
