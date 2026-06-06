import { useState, useEffect } from 'react';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { Plus, Search, Building2, Star, Edit2, Trash2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

const initForm = {
  companyName: '', category: '', gstNumber: '', contactNumber: '',
  email: '', address: '', status: 'pending', rating: 0, notes: '',
};

// ─── VendorForm extracted OUTSIDE VendorsPage ────────────────────────────────
// Defined here so React never unmounts/remounts it on parent re-renders,
// which would cause the input focus-loss bug on every keystroke.
function VendorForm({ form, setForm, onSubmit, onCancel, btnText }) {
  return (
    <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Company Name <span className="required">*</span></label>
          <input
            className="form-control"
            placeholder="Infra Supplies Pvt Ltd"
            value={form.companyName}
            onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">Category <span className="required">*</span></label>
          <select
            className="form-control"
            value={form.category}
            onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
            required
          >
            <option value="">Select category</option>
            {['IT', 'Furniture', 'Logistics', 'Constructions', 'Stationery', 'Electronics', 'Other'].map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">GST Number</label>
          <input
            className="form-control"
            placeholder="27AABCS1429B1Z5"
            value={form.gstNumber}
            onChange={e => setForm(f => ({ ...f, gstNumber: e.target.value }))}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Contact Number</label>
          <input
            className="form-control"
            placeholder="+91 98765 43210"
            value={form.contactNumber}
            onChange={e => setForm(f => ({ ...f, contactNumber: e.target.value }))}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Email</label>
          <input
            className="form-control"
            type="email"
            placeholder="vendor@example.com"
            value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-control"
            value={form.status}
            onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
          >
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Address</label>
        <input
          className="form-control"
          placeholder="456 Industrial Estate, Surat"
          value={form.address}
          onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Rating (0–5)</label>
        <input
          className="form-control"
          type="number"
          min={0}
          max={5}
          step={0.1}
          value={form.rating}
          onChange={e => setForm(f => ({ ...f, rating: e.target.value }))}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Notes</label>
        <textarea
          className="form-control"
          rows={2}
          placeholder="Additional notes..."
          value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
        />
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary">{btnText}</button>
      </div>
    </form>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

export default function VendorsPage() {
  const [vendors, setVendors] = useState([]);
  const [counts, setCounts] = useState({ all: 0, active: 0, pending: 0, blocked: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(initForm);

  const fetchVendors = async () => {
    setLoading(true);
    try {
      const params = {
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(search && { search }),
      };
      const res = await api.get('/vendors', { params });
      setVendors(res.data.vendors);
      setCounts(res.data.counts);
    } catch {
      toast.error('Failed to load vendors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVendors(); }, [statusFilter, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/vendors', form);
      toast.success('Vendor added successfully!');
      setModal(false);
      setForm(initForm);
      fetchVendors();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add vendor');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/vendors/${selected._id}`, form);
      toast.success('Vendor updated!');
      setEditModal(false);
      fetchVendors();
    } catch {
      toast.error('Failed to update vendor');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this vendor?')) return;
    try {
      await api.delete(`/vendors/${id}`);
      toast.success('Vendor removed');
      fetchVendors();
    } catch {
      toast.error('Failed to delete vendor');
    }
  };

  const openEdit = (v) => { setSelected(v); setForm({ ...v }); setEditModal(true); };
  const openView = (v) => { setSelected(v); setViewModal(true); };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {/* Navbar */}
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Vendors</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Manage supplier profiles and registrations</p>
          </div>
          <button className="btn btn-primary" onClick={() => { setForm(initForm); setModal(true); }}>
            <Plus size={16} /> Add Vendor
          </button>
        </div>

        <div className="page-content">
          {/* Search */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
            <div className="search-bar" style={{ maxWidth: 400 }}>
              <Search size={16} />
              <input
                placeholder="Search by name, GST number, category..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="filter-tabs" style={{ marginBottom: 20 }}>
            {[
              { key: 'all', label: `All (${counts.all})` },
              { key: 'active', label: `Active (${counts.active})` },
              { key: 'pending', label: `Pending (${counts.pending})` },
              { key: 'blocked', label: `Blocked (${counts.blocked})` },
            ].map(f => (
              <div
                key={f.key}
                className={`filter-tab ${statusFilter === f.key ? 'active' : ''}`}
                onClick={() => setStatusFilter(f.key)}
              >
                {f.label}
              </div>
            ))}
          </div>

          {/* Table */}
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Vendor Name</th>
                  <th>Category</th>
                  <th>GST No.</th>
                  <th>Contact</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40 }}><div className="spinner" /></td></tr>
                ) : vendors.length === 0 ? (
                  <tr><td colSpan={7}>
                    <div className="empty-state">
                      <Building2 size={40} /><h3>No vendors found</h3><p>Add your first vendor to get started</p>
                    </div>
                  </td></tr>
                ) : vendors.map(v => (
                  <tr key={v._id}>
                    <td style={{ fontWeight: 600 }}>{v.companyName}</td>
                    <td>
                      <span style={{ background: 'var(--bg-hover)', padding: '2px 10px', borderRadius: 100, fontSize: 12 }}>
                        {v.category}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 13 }}>{v.gstNumber || '—'}</td>
                    <td>{v.contactNumber || '—'}</td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Star size={13} style={{ color: 'var(--warning)', fill: 'var(--warning)' }} />
                        {v.rating || '0'}
                      </span>
                    </td>
                    <td><span className={`badge badge-${v.status}`}>{v.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openView(v)} title="View"><Eye size={14} /></button>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(v)} title="Edit"><Edit2 size={14} /></button>
                        <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(v._id)} title="Delete"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Add Modal */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title="Add New Vendor" subtitle="Register a new supplier" size="lg">
        <VendorForm
          form={form}
          setForm={setForm}
          onSubmit={handleCreate}
          onCancel={() => { setModal(false); setForm(initForm); }}
          btnText="Add Vendor"
        />
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Vendor" subtitle={selected?.companyName} size="lg">
        <VendorForm
          form={form}
          setForm={setForm}
          onSubmit={handleUpdate}
          onCancel={() => setEditModal(false)}
          btnText="Save Changes"
        />
      </Modal>

      {/* View Modal */}
      <Modal isOpen={viewModal} onClose={() => setViewModal(false)} title={selected?.companyName} subtitle={`${selected?.category} • ${selected?.status}`}>
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              ['GST Number', selected.gstNumber || '—'],
              ['Contact', selected.contactNumber || '—'],
              ['Email', selected.email || '—'],
              ['Address', selected.address || '—'],
              ['Rating', `${selected.rating}/5`],
              ['Status', selected.status],
              ['Notes', selected.notes || '—'],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{k}</span>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{v}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
