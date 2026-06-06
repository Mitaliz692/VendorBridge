import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Sidebar from '../components/Sidebar';
import { Download, Printer, Mail, CheckCircle, FileCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function InvoicePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [po, setPO] = useState(null);
  const [loading, setLoading] = useState(true);
  const [emailing, setEmailing] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [showEmailInput, setShowEmailInput] = useState(false);
  const printRef = useRef();

  useEffect(() => {
    api.get(`/purchase-orders/${id}`).then(res => { setPO(res.data.purchaseOrder); setLoading(false); })
      .catch(() => { toast.error('Failed to load invoice'); setLoading(false); });
  }, [id]);

  const handlePrint = () => window.print();

  const handleDownloadPDF = async () => {
    const el = printRef.current;
    if (!el) return;
    toast('Generating PDF...', { icon: '📄' });
    const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#fff' });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfW = pdf.internal.pageSize.getWidth();
    const pdfH = (canvas.height * pdfW) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH);
    pdf.save(`${po?.poNumber || 'invoice'}.pdf`);
    toast.success('PDF downloaded!');
  };

  const handleEmail = async () => {
    setEmailing(true);
    try {
      await api.post(`/purchase-orders/${id}/email`, { toEmail: emailInput || undefined });
      toast.success('Invoice emailed successfully!');
      setShowEmailInput(false); setEmailInput('');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to send email'); }
    finally { setEmailing(false); }
  };

  const handleMarkPaid = async () => {
    try {
      await api.put(`/purchase-orders/${id}/pay`);
      toast.success('Marked as paid!');
      setPO(prev => ({ ...prev, paymentStatus: 'paid' }));
    } catch { toast.error('Failed to update'); }
  };

  if (loading) return <div className="app-layout"><Sidebar /><main className="main-content"><div className="loading-center" style={{ marginTop: 'var(--navbar-height)' }}><div className="spinner spinner-lg" /></div></main></div>;
  if (!po) return null;

  const vendor = po.vendorId;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div style={{ position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0, height: 'var(--navbar-height)', background: 'rgba(17,20,34,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', padding: '0 32px', zIndex: 90 }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Purchase Order & Invoice</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{po.poNumber} — auto-generated after approval</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary btn-sm" onClick={handleDownloadPDF}><Download size={14} /> Download PDF</button>
            <button className="btn btn-secondary btn-sm" onClick={handlePrint}><Printer size={14} /> Print</button>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowEmailInput(!showEmailInput)}><Mail size={14} /> Email Invoice</button>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>← Back</button>
          </div>
        </div>

        <div className="page-content">
          {showEmailInput && (
            <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 12, alignItems: 'center' }}>
              <input className="form-control" style={{ flex: 1 }} placeholder={`Send to (default: ${vendor?.email || 'vendor email'})`}
                value={emailInput} onChange={e => setEmailInput(e.target.value)} />
              <button className="btn btn-primary" onClick={handleEmail} disabled={emailing}>
                {emailing ? <span className="spinner" /> : <><Mail size={15} /> Send</>}
              </button>
            </div>
          )}

          {/* Invoice Document */}
          <div ref={printRef} className="card" style={{ maxWidth: 820, margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, paddingBottom: 20, borderBottom: '2px solid var(--accent)' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <div style={{ width: 36, height: 36, background: 'var(--accent)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, color: '#000', fontSize: 14 }}>VB</div>
                  <span style={{ fontSize: 20, fontWeight: 800 }}>VendorBridge</span>
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Purchase Order & Tax Invoice</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)' }}>{po.poNumber}</div>
                <span className={`badge badge-${po.paymentStatus}`} style={{ marginTop: 4 }}>{po.paymentStatus}</span>
              </div>
            </div>

            {/* Bill To / Vendor */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Bill To</div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{po.billTo?.orgName}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{po.billTo?.address}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>GSTIN: {po.billTo?.gstin}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Vendor</div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{vendor?.companyName}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{vendor?.address}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>GSTIN: {vendor?.gstNumber}</div>
              </div>
            </div>

            {/* Dates */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24, background: 'var(--bg-elevated)', borderRadius: 8, padding: 16 }}>
              {[
                ['PO Number', po.poNumber],
                ['Invoice Date', po.invoiceDate ? format(new Date(po.invoiceDate), 'dd MMM yyyy') : '—'],
                ['PO Date', po.poDate ? format(new Date(po.poDate), 'dd MMM yyyy') : '—'],
                ['Due Date', po.dueDate ? format(new Date(po.dueDate), 'dd MMM yyyy') : '—'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{k}:</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{v}</span>
                </div>
              ))}
            </div>

            {/* Line Items Table */}
            <div className="table-wrapper" style={{ marginBottom: 20 }}>
              <table className="table">
                <thead><tr><th>Item</th><th style={{ textAlign: 'center' }}>Qty</th><th style={{ textAlign: 'right' }}>Unit Price (₹)</th><th style={{ textAlign: 'right' }}>Total (₹)</th></tr></thead>
                <tbody>
                  {po.lineItems?.map((li, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 600 }}>{li.item}</td>
                      <td style={{ textAlign: 'center' }}>{li.qty}</td>
                      <td style={{ textAlign: 'right' }}>₹{li.unitPrice?.toLocaleString()}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>₹{li.total?.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr style={{ background: 'var(--bg-elevated)' }}>
                    <td colSpan={3} style={{ textAlign: 'right', fontWeight: 600 }}>Subtotal</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>₹{po.subtotal?.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>CGST (9%)</td>
                    <td style={{ textAlign: 'right' }}>₹{po.cgst?.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>SGST (9%)</td>
                    <td style={{ textAlign: 'right' }}>₹{po.sgst?.toLocaleString()}</td>
                  </tr>
                  <tr style={{ background: 'var(--accent-glow)', borderTop: '2px solid var(--accent)' }}>
                    <td colSpan={3} style={{ textAlign: 'right', fontWeight: 800, fontSize: 16 }}>Grand Total</td>
                    <td style={{ textAlign: 'right', fontWeight: 800, fontSize: 18, color: 'var(--accent)' }}>₹{po.grandTotal?.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 13 }}>Status:</span>
                <span className={`badge badge-${po.paymentStatus}`} style={{ fontSize: 13 }}>{po.paymentStatus === 'pending' ? 'Pending Payment' : 'Paid'}</span>
                {po.paymentStatus === 'pending' && (
                  <button className="btn btn-primary btn-sm" onClick={handleMarkPaid}>
                    <CheckCircle size={14} /> Mark as Paid
                  </button>
                )}
              </div>
              {po.emailSentAt && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Email sent: {format(new Date(po.emailSentAt), 'dd MMM yyyy, h:mm a')}</span>}
            </div>
          </div>
        </div>
      </main>
      <style>{`@media print { .sidebar, .main-content > div:first-child { display: none !important; } .main-content { margin-left: 0; } .page-content { margin-top: 0; } }`}</style>
    </div>
  );
}
