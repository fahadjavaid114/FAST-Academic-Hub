import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';
import API from '../apiConfig';

const AdminLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoading(true);
    try {
      const res = await axios.post(`${API}/auth/admin/login`, { email, password });
      sessionStorage.setItem('adminEmail', res.data.email);
      navigate('/admin/dashboard');
    } catch (err) {
      setLoginError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-color)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Ambient glow */}
      <div style={{
        position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)',
        width: '600px', height: '600px',
        background: 'radial-gradient(circle, rgba(0,168,107,0.08) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      <div style={{ width: '100%', maxWidth: '440px', padding: '24px', position: 'relative', zIndex: 1 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: '72px', height: '72px', borderRadius: '20px',
            background: 'rgba(0,168,107,0.15)', border: '1px solid rgba(0,168,107,0.3)',
            marginBottom: '20px'
          }}>
            <Shield size={36} style={{ color: 'var(--primary-green)' }} />
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '700', marginBottom: '8px' }}>FAST Academic Hub</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Secure Admin Access</p>
        </div>

        {/* Login Card */}
        <div className="glass-panel" style={{ padding: '40px' }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: '600', marginBottom: '28px' }}>Sign in to continue</h2>

          {loginError && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', color: '#ef4444',
              padding: '12px 16px', borderRadius: '10px', marginBottom: '20px',
              fontSize: '0.9rem', border: '1px solid rgba(239,68,68,0.2)',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}>
              <span>⚠</span> {loginError}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
              Admin Email
            </label>
            <div style={{ position: 'relative', marginBottom: '20px' }}>
              <Mail size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="email"
                className="input-main"
                placeholder="admin@email.com"
                style={{ paddingLeft: '44px', marginBottom: '0' }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
              Password
            </label>
            <div style={{ position: 'relative', marginBottom: '32px' }}>
              <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-main"
                placeholder="••••••••"
                style={{ paddingLeft: '44px', paddingRight: '44px', marginBottom: '0' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={isLoading}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              {isLoading ? 'Authenticating...' : <><span>Sign In</span><ArrowRight size={18} /></>}
            </button>

            <p style={{ marginTop: '16px', fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              For teacher registration, please contact admin at <strong style={{ color: 'var(--primary-green)' }}>admin@example.test</strong>
            </p>
          </form>
        </div>

        {/* Back link */}
        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <a href="/" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textDecoration: 'none' }}>
            ← Back to Student Portal
          </a>
        </div>


      </div>
    </div>
  );
};

export default AdminLogin;
