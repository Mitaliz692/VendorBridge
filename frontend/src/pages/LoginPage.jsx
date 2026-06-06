import { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { User, Lock, Mail, Phone, Globe, ChevronRight, Eye, EyeOff,
  ShieldCheck, TrendingUp, FileBarChart, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [tab, setTab] = useState('login');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const avatarRef = useRef();
  const navigate = useNavigate();
  const { login } = useAuth();

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    firstName: '', lastName: '', email: '', password: '',
    phone: '', role: 'procurement_officer', country: '',
    additionalInfo: '', companyName: '', category: '', gstNumber: '',
  });
  const [errors, setErrors] = useState({});

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', loginForm);
      login(res.data.token, res.data.user);
      toast.success(`Welcome back, ${res.data.user.firstName}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(regForm).forEach(([k, v]) => fd.append(k, v));
      if (avatarRef.current?.files[0]) fd.append('avatar', avatarRef.current.files[0]);
      const res = await api.post('/auth/register', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      login(res.data.token, res.data.user);
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: forgotEmail });
      toast.success('Password reset email sent! Check your inbox.');
      setForgotMode(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error sending reset email');
    } finally { setLoading(false); }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) setAvatarPreview(URL.createObjectURL(file));
  };

  return (
    <div className="auth-page">
      {/* Left Panel */}
      <div className="auth-left">
        <div className="auth-brand">
          <div className="auth-brand-logo">VB</div>
          <h1>Vendor<span>Bridge</span></h1>
          <p>The intelligent procurement ERP for modern organizations. Streamline vendors, RFQs, and approvals.</p>
        </div>
        <div className="auth-features">
          {[
            { icon: Building2, text: 'Manage vendors & GST records' },
            { icon: FileBarChart, text: 'Create RFQs & compare quotations' },
            { icon: ShieldCheck, text: 'Multi-level approval workflows' },
            { icon: TrendingUp, text: 'Real-time analytics & reports' },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="auth-feature">
              <div className="auth-feature-icon"><Icon size={18} /></div>
              <span className="auth-feature-text">{text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div className="auth-right">
        <div className="auth-card slide-up">
          {forgotMode ? (
            <>
              <h2>Reset Password</h2>
              <p>Enter your email and we'll send you a reset link.</p>
              <form className="auth-form" onSubmit={handleForgotPassword}>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div className="search-bar">
                    <Mail size={16} />
                    <input className="form-control" style={{ paddingLeft: '40px' }}
                      type="email" placeholder="you@example.com" value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)} required />
                  </div>
                </div>
                <button className="btn btn-primary btn-lg" type="submit" disabled={loading} style={{ width: '100%' }}>
                  {loading ? <span className="spinner" /> : <><Mail size={16} /> Send Reset Email</>}
                </button>
                <button type="button" className="btn btn-ghost" style={{ width: '100%' }} onClick={() => setForgotMode(false)}>
                  Back to Login
                </button>
              </form>
            </>
          ) : (
            <>
              <h2>{tab === 'login' ? 'Welcome back' : 'Create account'}</h2>
              <p>{tab === 'login' ? 'Sign in to your VendorBridge account' : 'Join VendorBridge to get started'}</p>

              <div className="auth-tabs">
                <div className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>Sign In</div>
                <div className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => setTab('register')}>Register</div>
              </div>

              {tab === 'login' ? (
                <form className="auth-form" onSubmit={handleLoginSubmit}>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <div className="search-bar">
                      <Mail size={16} />
                      <input className="form-control" style={{ paddingLeft: '40px' }}
                        type="email" placeholder="you@example.com" value={loginForm.email}
                        onChange={e => setLoginForm({ ...loginForm, email: e.target.value })} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <div style={{ position: 'relative' }}>
                      <Lock size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input className="form-control" style={{ paddingLeft: '40px', paddingRight: '40px' }}
                        type={showPass ? 'text' : 'password'} placeholder="••••••••" value={loginForm.password}
                        onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} required />
                      <button type="button" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', display: 'flex' }}
                        onClick={() => setShowPass(!showPass)}>
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="auth-link" onClick={() => setForgotMode(true)}>Forgot password?</span>
                  </div>
                  <button className="btn btn-primary btn-lg" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                    {loading ? <span className="spinner" /> : <>Sign In <ChevronRight size={16} /></>}
                  </button>
                </form>
              ) : (
                <form className="auth-form" onSubmit={handleRegisterSubmit} style={{ maxHeight: '60vh', overflowY: 'auto', paddingRight: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
                    <div className="avatar-upload">
                      <div className="avatar-preview" onClick={() => avatarRef.current?.click()}>
                        {avatarPreview ? <img src={avatarPreview} alt="avatar" /> : <User size={28} />}
                      </div>
                      <input ref={avatarRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Click to upload photo</span>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name <span className="required">*</span></label>
                      <input className="form-control" placeholder="John" value={regForm.firstName}
                        onChange={e => setRegForm({ ...regForm, firstName: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name <span className="required">*</span></label>
                      <input className="form-control" placeholder="Doe" value={regForm.lastName}
                        onChange={e => setRegForm({ ...regForm, lastName: e.target.value })} required />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email <span className="required">*</span></label>
                      <input className="form-control" type="email" placeholder="you@example.com" value={regForm.email}
                        onChange={e => setRegForm({ ...regForm, email: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-control" placeholder="+91 98765 43210" value={regForm.phone}
                        onChange={e => setRegForm({ ...regForm, phone: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Role <span className="required">*</span></label>
                      <select className="form-control" value={regForm.role}
                        onChange={e => setRegForm({ ...regForm, role: e.target.value })}>
                        <option value="procurement_officer">Procurement Officer</option>
                        <option value="manager">Manager / Approver</option>
                        <option value="vendor">Vendor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Country</label>
                      <input className="form-control" placeholder="India" value={regForm.country}
                        onChange={e => setRegForm({ ...regForm, country: e.target.value })} />
                    </div>
                  </div>

                  {/* Vendor-specific fields — shown only when role = vendor */}
                  {regForm.role === 'vendor' && (
                    <>
                      <div style={{ padding: '10px 14px', background: 'var(--accent-glow)', border: '1px solid var(--accent-border)', borderRadius: 8, fontSize: 12, color: 'var(--accent)' }}>
                        ✦ As a vendor, your company profile will be visible to procurement officers immediately after registration.
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Company Name <span className="required">*</span></label>
                          <input className="form-control" placeholder="Infra Supplies Pvt Ltd"
                            value={regForm.companyName}
                            onChange={e => setRegForm({ ...regForm, companyName: e.target.value })}
                            required />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Category <span className="required">*</span></label>
                          <select className="form-control" value={regForm.category}
                            onChange={e => setRegForm({ ...regForm, category: e.target.value })}
                            required>
                            <option value="">Select category</option>
                            {['IT', 'Furniture', 'Logistics', 'Constructions', 'Stationery', 'Electronics', 'Other'].map(c => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">GST Number</label>
                        <input className="form-control" placeholder="27AABCS1429B1Z5"
                          value={regForm.gstNumber}
                          onChange={e => setRegForm({ ...regForm, gstNumber: e.target.value })} />
                      </div>
                    </>
                  )}

                  <div className="form-group">
                    <label className="form-label">Password <span className="required">*</span></label>
                    <input className="form-control" type="password" placeholder="Min. 6 characters" value={regForm.password}
                      onChange={e => setRegForm({ ...regForm, password: e.target.value })} required minLength={6} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Additional Information</label>
                    <textarea className="form-control" placeholder="Tell us about yourself or your organization..." value={regForm.additionalInfo}
                      onChange={e => setRegForm({ ...regForm, additionalInfo: e.target.value })} rows={3} />
                  </div>
                  <button className="btn btn-primary btn-lg" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                    {loading ? <span className="spinner" /> : <>Create Account <ChevronRight size={16} /></>}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
