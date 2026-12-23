import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { GraduationCap, MessageSquare, Send, CheckCircle, Clock, LogOut, BookOpen, Menu, Shield, ArrowRight } from 'lucide-react';

import API from '../apiConfig';

const StudentDashboard = () => {
  const rollNo = sessionStorage.getItem('studentRoll') || '';
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [activeTab, setActiveTab] = useState('marks');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [queries, setQueries] = useState([]);
  const [showQueryModal, setShowQueryModal] = useState(false);
  const [queryCourseName, setQueryCourseName] = useState('');
  const [queryMessage, setQueryMessage] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

    const verifyToken = async (t) => {
      console.log('Attempting to verify token:', t);
      try {
        const res = await axios.post(`${API}/auth/student/verify`, { token: t });
        sessionStorage.clear();
        sessionStorage.setItem('studentRoll', res.data.rollNo);
        window.location.href = '/student/dashboard'; 
      } catch (err) {
        console.error('Token verification error:', err.response?.data || err.message);
        setVerifyError(err.response?.data?.error || 'Your login link is invalid or has expired.');
      }
    };

    if (token) {
      verifyToken(token);
      return;
    }

    if (!rollNo) {
      window.location.href = '/';
      return;
    }
    fetchData();
  }, []);

  if (verifyError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8 text-center" style={{ background: 'var(--bg-color)' }}>
        <div className="glass-panel" style={{ padding: '48px', maxWidth: '450px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
          <div style={{ background: 'rgba(0, 168, 107, 0.1)', padding: '24px', borderRadius: '50%', color: 'var(--primary-green)', boxShadow: '0 0 40px rgba(0, 168, 107, 0.2)' }}>
             <Shield size={64} />
          </div>
          <h2 className="text-2xl font-bold" style={{ color: '#ef4444' }}>Login Failed</h2>
          <p className="text-muted" style={{ marginBottom: '8px' }}>{verifyError}</p>
          <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.2)', marginBottom: '16px' }}>
             Error Code: {verifyError.includes('expired') ? 'EXP_LNK' : 'INV_TKN'}
          </div>
          <button onClick={() => window.location.href = '/'} className="btn-primary w-full">
             Go Back to Home
          </button>
        </div>
      </div>
    );
  }

  const fetchData = async () => {
    try {
      const [coursesRes, queriesRes] = await Promise.all([
        axios.get(`${API}/courses/student/${rollNo}`),
        axios.get(`${API}/queries/student/${rollNo}`)
      ]);
      setCourses(coursesRes.data);
      setQueries(queriesRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const submitQuery = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      await axios.post(`${API}/queries/create`, {
        rollNo,
        courseName: queryCourseName,
        message: queryMessage,
        teacherId: selectedCourse?.teacherEmail || '',
      });
      setShowQueryModal(false);
      setQueryMessage('');
      fetchData();
    } catch (err) {
      alert('Failed to submit query');
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="dashboard-layout" style={{ backgroundColor: 'var(--bg-color)' }}>
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} style={{ borderRight: '1px solid var(--border-color)', background: 'rgba(13, 20, 37, 0.95)', backdropFilter: 'blur(20px)' }}>
        <div>
          <div className="flex items-center gap-3" style={{ marginBottom: '40px', padding: '0 12px' }}>
            <img src="/logo.svg" alt="FAST" className="portal-logo-sm" style={{ filter: 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.3))' }} />
            <h2 className="text-xl font-bold font-outfit tracking-tight">Academic Hub</h2>
          </div>
          
          <div style={{ padding: '0 12px', marginBottom: '40px' }}>
            <p className="text-xs font-bold" style={{ color: 'var(--primary-green)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px' }}>Student Profile</p>
            <p className="text-lg font-bold font-outfit" style={{ color: 'white' }}>{rollNo}</p>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button 
              onClick={() => setActiveTab('marks')}
              className={`sidebar-nav-item ${activeTab === 'marks' ? 'active' : ''}`}
            >
              <GraduationCap size={20} /> My Courses
            </button>
            <button 
              onClick={() => setActiveTab('queries')}
              className={`sidebar-nav-item ${activeTab === 'queries' ? 'active' : ''}`}
            >
              <MessageSquare size={20} /> Support Queries
            </button>
          </nav>
        </div>

        <button 
          onClick={() => { sessionStorage.clear(); window.location.href = '/'; }}
          className="sidebar-nav-item"
          style={{ marginTop: 'auto', color: '#ef4444' }}
        >
          <LogOut size={20} /> Terminate Session
        </button>
      </aside>

      {/* Main */}
      <main className="flex-grow p-10 animate-fade-in" style={{ overflowX: 'auto', width: '100%', background: 'radial-gradient(circle at top right, rgba(16, 185, 129, 0.02), transparent)' }}>
        <button className="mobile-menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
          <Menu size={24} />
        </button>

        {/* Overlay for mobile sidebar */}
        {sidebarOpen && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(4px)' }} onClick={() => setSidebarOpen(false)} />
        )}

        {/* ==================== MY COURSES ==================== */}
        {activeTab === 'marks' && !selectedCourse && (
          <>
            <div style={{ marginBottom: '48px' }}>
              <h1 className="text-5xl font-bold font-outfit" style={{ marginBottom: '12px', letterSpacing: '-0.02em' }}>My Courses</h1>
              <p className="text-muted text-lg">Select a specialized track to monitor your academic performance.</p>
            </div>

            {courses.length === 0 ? (
              <div className="glass-panel" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)', borderStyle: 'dashed' }}>
                No active course enrollments detected.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
                {courses.map(c => (
                  <div key={c._id} className="glass-panel" style={{ padding: '32px', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}
                    onClick={() => setSelectedCourse(c)}
                  >
                    <div style={{ position: 'absolute', top: 0, right: 0, width: '100px', height: '100px', background: 'radial-gradient(circle at top right, rgba(16, 185, 129, 0.1), transparent)', pointerEvents: 'none' }}></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                      <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <BookOpen size={24} style={{ color: 'var(--primary-green)' }} />
                      </div>
                      <h3 className="text-xl font-bold font-outfit">{c.courseName}</h3>
                    </div>
                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                      <p className="text-sm text-muted" style={{ marginBottom: '6px' }}>Lead Instructor</p>
                      <p className="font-semibold" style={{ color: 'var(--text-main)' }}>{c.teacherName || 'Faculty Member'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ==================== COURSE DETAIL ==================== */}
        {activeTab === 'marks' && selectedCourse && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '48px' }}>
              <button onClick={() => setSelectedCourse(null)}
                className="btn-secondary"
                style={{ width: '48px', height: '48px', padding: 0, borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ArrowRight size={20} style={{ transform: 'rotate(180deg)' }} />
              </button>
              <div>
                <h1 className="text-5xl font-bold font-outfit" style={{ letterSpacing: '-0.02em', marginBottom: '8px' }}>{selectedCourse.courseName}</h1>
                <div className="flex items-center gap-3">
                   <div style={{ padding: '4px 12px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--primary-green)', fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.05em' }}>
                      INSTRUCTOR
                   </div>
                   <p className="text-muted font-medium">{selectedCourse.teacherName || 'Faculty Member'}</p>
                </div>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '48px', maxWidth: '900px', marginBottom: '40px', background: 'linear-gradient(to bottom right, var(--surface-glass), rgba(13, 20, 37, 0.4))' }}>
              <h3 className="text-2xl font-bold font-outfit" style={{ marginBottom: '32px' }}>Performance Breakdown</h3>
              {(selectedCourse.columns || []).length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-dim)', border: '1px dashed var(--border-color)', borderRadius: '16px' }}>
                  No assessment data available for this course yet.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '16px' }}>
                  {([...(selectedCourse.columns || [])].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))).map(col => {
                    const val = selectedCourse.studentData?.marks?.[col] ?? '—';
                    const stats = selectedCourse.statistics?.[col] || { avg: 0, max: 0, min: 0 };
                    return (
                      <div key={col} style={{
                        display: 'flex', flexDirection: 'column', gap: '12px',
                        padding: '24px', borderRadius: '16px',
                        background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseOver={e => e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)'}
                      onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border-color)'}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="font-bold text-lg font-outfit">{col}</span>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{
                              fontSize: '1.5rem', fontWeight: 800, fontFamily: 'Outfit',
                              color: val !== '—' ? 'var(--primary-green)' : 'var(--text-dim)'
                            }}>
                              {val}
                            </span>
                            <span style={{ fontSize: '0.9rem', color: 'var(--text-dim)', marginLeft: '6px', fontWeight: 500 }}>
                              / {selectedCourse.columnTotalMarks?.[col] || '—'}
                            </span>
                          </div>
                        </div>
                        
                        {/* Subtle Stats Row */}
                        <div style={{ display: 'flex', gap: '24px', fontSize: '0.8rem', opacity: 0.8, paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                           <div className="flex items-center gap-2">
                             <span style={{ color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.65rem' }}>Average</span>
                             <span style={{ color: 'var(--primary-green)', fontWeight: 700 }}>{stats.avg}</span>
                           </div>
                           <div className="flex items-center gap-2">
                             <span style={{ color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.65rem' }}>Highest</span>
                             <span style={{ color: 'white', fontWeight: 700 }}>{stats.max}</span>
                           </div>
                           <div className="flex items-center gap-2">
                             <span style={{ color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.65rem' }}>Lowest</span>
                             <span style={{ color: '#ef4444', fontWeight: 700 }}>{stats.min}</span>
                           </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div style={{ marginTop: '40px', paddingTop: '32px', borderTop: '1px solid var(--border-color)' }}>
                <button
                  className="btn-secondary w-full"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
                  onClick={() => {
                    setQueryCourseName(selectedCourse.courseName);
                    setShowQueryModal(true);
                  }}
                >
                  <MessageSquare size={18} /> Raise Academic Query
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== QUERIES TAB ==================== */}
        {activeTab === 'queries' && (
          <>
            <h1 className="text-3xl font-bold" style={{ marginBottom: '8px' }}>My Queries</h1>
            <p className="text-muted" style={{ marginBottom: '32px' }}>Track your submitted queries</p>

            {queries.length === 0 ? (
              <div className="glass-panel" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
                You haven't submitted any queries yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '700px' }}>
                {queries.map(q => (
                  <div key={q._id} className="glass-panel" style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <span className="font-bold text-green">{q.courseName}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {q.status === 'Resolved' ? <CheckCircle size={14} style={{ color: 'var(--primary-green)' }} /> : <Clock size={14} style={{ color: '#eab308' }} />}
                        <span style={{ fontSize: '0.8rem', color: q.status === 'Resolved' ? 'var(--primary-green)' : '#eab308' }}>{q.status}</span>
                      </div>
                    </div>
                    <div style={{ background: 'rgba(0,0,0,0.2)', padding: '14px', borderRadius: '8px', marginBottom: q.reply ? '14px' : 0 }}>
                      <p>{q.message}</p>
                    </div>
                    {q.reply && (
                      <div style={{ borderLeft: '3px solid var(--primary-green)', paddingLeft: '14px', marginTop: '12px' }}>
                        <p className="text-sm text-muted" style={{ marginBottom: '4px' }}>{q.teacherName || 'Teacher'}'s Reply:</p>
                        <p>{q.reply}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Query Modal */}
      {showQueryModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '32px' }}>
            <h3 className="text-2xl font-bold" style={{ marginBottom: '8px' }}>Raise Query</h3>
            <p className="text-muted" style={{ marginBottom: '24px' }}>Course: {queryCourseName}</p>

            <form onSubmit={submitQuery}>
              <textarea
                className="input-main"
                rows="5"
                placeholder="Describe your concern about the marks..."
                style={{ marginBottom: '24px', resize: 'none' }}
                value={queryMessage}
                onChange={(e) => setQueryMessage(e.target.value)}
                required
              ></textarea>

              <div className="flex gap-4">
                <button type="button" className="btn-secondary w-full" onClick={() => setShowQueryModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary w-full" disabled={submitLoading}>
                  {submitLoading ? 'Sending...' : 'Submit Query'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
