import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API from '../apiConfig';
import { UserPlus, Settings, LogOut, Trash2, Menu, Shield } from 'lucide-react';

const AdminDashboard = () => {
  const [teachers, setTeachers] = useState([]);
  
  // New teacher form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [password, setPassword] = useState('');
  
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // The fixed admin login
  const adminEmail = sessionStorage.getItem('adminEmail');

  const fetchTeachers = async () => {
    try {
      const res = await axios.get(`${API}/admin/teachers`);
      setTeachers(res.data);
    } catch (err) {
      console.error('Error fetching teachers', err);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const generatePassword = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$';
    let pass = '';
    for(let i=0; i<10; i++) {
       pass += chars.charAt(crypto.getRandomValues(new Uint32Array(1))[0] % chars.length);
    }
    setPassword(pass);
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    if (!/^[^@\s]+@example\.test$/i.test(email)) {
       setMessage('Teacher email must be a valid @example.test address.');
       return;
    }

    setIsLoading(true);
    setMessage('');
    try {
      await axios.post(`${API}/admin/teachers`, {
        fullName,
        email,
        department,
        password,
        adminEmail
      });
      setMessage('Demo teacher profile created. No email was sent.');
      setFullName('');
      setEmail('');
      setPassword('');
      fetchTeachers();
    } catch (err) {
      console.error('Teacher creation failed');
      const serverError = err.response?.data?.error;
      setMessage(serverError || 'Failed to reach server. Check browser console.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTeacher = async (id) => {
    if (!window.confirm('Delete this teacher?')) return;
    try {
      await axios.delete(`${API}/admin/teachers/${id}?adminEmail=${adminEmail}`);
      fetchTeachers();
    } catch (err) {
      setMessage('Failed to delete teacher');
    }
  };

  return (
    <div className="dashboard-layout" style={{ backgroundColor: 'var(--bg-color)' }}>
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} style={{ borderRight: '1px solid var(--border-color)', background: 'rgba(13, 20, 37, 0.95)', backdropFilter: 'blur(20px)' }}>
        <div>
          <div className="flex items-center gap-3" style={{ marginBottom: '40px', padding: '0 12px' }}>
            <div style={{ background: 'linear-gradient(135deg, #EF4444, #F87171)', width: '40px', height: '40px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
              <Shield size={24} />
            </div>
            <h2 className="text-xl font-bold font-outfit tracking-tight">Admin Ops</h2>
          </div>

          <div style={{ padding: '0 12px', marginBottom: '40px' }}>
            <p className="text-xs font-bold" style={{ color: '#EF4444', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px' }}>Root Authority</p>
            <p className="text-lg font-bold font-outfit" style={{ color: 'white' }}>System Admin</p>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
             <button 
               className="sidebar-nav-item active"
               style={{ color: '#EF4444', background: 'rgba(239, 68, 68, 0.1)' }}
             >
               <Settings size={20} /> Manage Faculty
             </button>
          </nav>
        </div>

        <button 
          onClick={() => window.location.href = '/'}
          className="sidebar-nav-item"
          style={{ marginTop: 'auto', color: '#94A3B8' }}
        >
          <LogOut size={20} /> Exit Admin Mode
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-10 animate-fade-in" style={{ overflowX: 'auto', background: 'radial-gradient(circle at top right, rgba(239, 68, 68, 0.02), transparent)' }}>
        <button className="mobile-menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
          <Menu size={24} />
        </button>

        {/* Overlay for mobile sidebar */}
        {sidebarOpen && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(4px)' }} onClick={() => setSidebarOpen(false)} />
        )}

        <header style={{ marginBottom: '48px' }}>
          <h1 className="text-5xl font-bold font-outfit" style={{ marginBottom: '12px', letterSpacing: '-0.02em' }}>Faculty Governance</h1>
          <p className="text-muted text-lg">Administrative control center for instructor credentials and departmental access.</p>
        </header>

        <div className="home-cards-container" style={{ alignItems: 'flex-start', gap: '32px' }}>
            {/* Create Teacher Form */}
            <div className="glass-panel" style={{ padding: '48px', flex: 1, position: 'sticky', top: '32px', background: 'radial-gradient(circle at top left, rgba(239, 68, 68, 0.03), transparent)' }}>
                <div className="flex items-center gap-4 mb-8">
                   <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#EF4444' }}>
                      <UserPlus size={24} />
                   </div>
                   <h3 className="text-2xl font-bold font-outfit">Deploy New Faculty</h3>
                </div>

                {message && (
                  <div style={{ padding: '16px', background: message.includes('success') ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)', color: message.includes('success') ? 'var(--primary-green)' : '#EF4444', borderRadius: '12px', marginBottom: '24px', border: '1px solid currentColor', opacity: 0.8 }}>
                     {message}
                  </div>
                )}

                <form onSubmit={handleCreateTeacher} className="flex flex-col gap-6">
                    <div>
                      <label className="block text-xs font-bold text-dim mb-3" style={{ letterSpacing: '0.05em' }}>FULL NAME</label>
                      <input 
                        type="text" 
                        className="input-main" 
                        placeholder="e.g. Dr. Ayesha Khan"
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-dim mb-3" style={{ letterSpacing: '0.05em' }}>INSTITUTIONAL EMAIL</label>
                      <input 
                        type="email" 
                        className="input-main" 
                        placeholder="e.g. name@example.test"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-dim mb-3" style={{ letterSpacing: '0.05em' }}>DEPARTMENT</label>
                      <select 
                        className="input-main" 
                        value={department}
                        onChange={e => setDepartment(e.target.value)}
                        style={{ appearance: 'none', background: 'rgba(0,0,0,0.2) url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2364748B\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'m6 9 6 6 6-6\'/%3E%3C/svg%3E") no-repeat right 16px center' }}
                      >
                          <option value="Computer Science">Computer Science</option>
                          <option value="Software Engineering">Software Engineering</option>
                          <option value="Artificial Intelligence">Artificial Intelligence</option>
                          <option value="Data Science">Data Science</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-dim mb-3" style={{ letterSpacing: '0.05em' }}>CREDENTIAL KEY</label>
                      <div className="flex gap-3">
                          <input 
                            type="text" 
                            className="input-main" 
                            style={{ marginBottom: 0 }}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                          />
                          <button type="button" className="btn-secondary" style={{ whiteSpace: 'nowrap' }} onClick={generatePassword}>Auto-Gen</button>
                      </div>
                    </div>

                    <button type="submit" className="btn-primary w-full" style={{ background: 'linear-gradient(135deg, #EF4444, #B91C1C)', color: 'white', padding: '18px' }} disabled={isLoading}>
                       {isLoading ? 'Processing...' : 'Authorize Faculty Member'}
                    </button>
                </form>
            </div>

            {/* List of Teachers */}
            <div className="glass-panel" style={{ padding: '48px', flex: 1.5, background: 'linear-gradient(to bottom right, var(--surface-glass), rgba(13, 20, 37, 0.4))' }}>
                <h3 className="text-3xl font-bold font-outfit mb-8">Authorized Faculty ({teachers.length})</h3>
                
                {teachers.length === 0 ? (
                   <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-dim)', border: '1px dashed var(--border-color)', borderRadius: '20px' }}>
                      No teacher profiles detected in the system registry.
                   </div>
                ) : (
                   <div style={{ display: 'grid', gap: '20px' }}>
                      {teachers.map(t => (
                         <div key={t._id} className="animate-fade-in" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', padding: '24px', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.3s ease' }}
                          onMouseOver={e => e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)'}
                          onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border-color)'}
                         >
                            <div>
                               <h4 className="text-xl font-bold font-outfit" style={{ color: 'white', marginBottom: '4px' }}>{t.fullName}</h4>
                               <div className="flex items-center gap-3">
                                  <span className="text-sm font-bold" style={{ color: '#EF4444', letterSpacing: '0.05em' }}>{t.department}</span>
                                  <span style={{ color: 'var(--text-dim)' }}>•</span>
                                  <span className="text-sm text-muted">{t.email}</span>
                               </div>
                            </div>
                            <button 
                               onClick={() => handleDeleteTeacher(t._id)}
                               style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#EF4444', cursor: 'pointer', padding: '12px', borderRadius: '12px', transition: 'all 0.3s ease' }}
                               onMouseOver={e => { e.currentTarget.style.background = '#EF4444'; e.currentTarget.style.color = 'white'; }}
                               onMouseOut={e => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'; e.currentTarget.style.color = '#EF4444'; }}
                               title="Revoke Access"
                            >
                               <Trash2 size={20} />
                            </button>
                         </div>
                      ))}
                   </div>
                )}
            </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
