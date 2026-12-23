import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Presentation, Shield, ArrowRight } from 'lucide-react';
import axios from 'axios';
import API from '../apiConfig';

const Home = () => {
  const navigate = useNavigate();

  // States for Student
  const [rollNo, setRollNo] = useState('');
  const [studentLoginMsg, setStudentLoginMsg] = useState('');
  const [studentLoginError, setStudentLoginError] = useState('');
  const [isSendingMagicLink, setIsSendingMagicLink] = useState(false);

  // States for Teacher
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const canvasRef = useRef(null);

  // 3D Glitter Animation Logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    let w, h;
    const particles = [];
    const colors = ['#3B82F6', '#10B981', '#EF4444', '#60A5FA', '#34D399', '#FCA5A5', '#FFFFFF'];

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };

    class Particle {
      constructor() {
        this.init();
      }
      init() {
        this.x = Math.random() * (w || window.innerWidth);
        this.y = Math.random() * (h || window.innerHeight);
        this.size = Math.random() * 60 + 30; // Sharp radiant lights
        this.speedX = Math.random() * 0.3 - 0.15;
        this.speedY = Math.random() * 0.3 - 0.15;
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.alpha = 0;
        this.maxAlpha = Math.random() * 0.6 + 0.2; // Brighter/More luminous
        this.fadeSpeed = Math.random() * 0.005 + 0.002; // Faster "flashing"
        this.fading = true;
      }
      update() {
        this.x += this.speedX;
        this.y += this.speedY;

        if (this.fading) {
          this.alpha += this.fadeSpeed;
          if (this.alpha >= this.maxAlpha) this.fading = false;
        } else {
          this.alpha -= this.fadeSpeed;
          if (this.alpha <= 0) this.init();
        }

        if (this.x < -100) this.x = w + 100;
        if (this.x > w + 100) this.x = -100;
        if (this.y < -100) this.y = h + 100;
        if (this.y > h + 100) this.y = -100;
      }
      draw() {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter'; // Makes lights "flash" and blend intensely
        ctx.globalAlpha = Math.max(0, this.alpha);

        // Radiant Gradient
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        gradient.addColorStop(0, '#ffffff'); // Luminous white core
        gradient.addColorStop(0.1, this.color);
        gradient.addColorStop(0.4, this.color + '66'); // Fading outer glow
        gradient.addColorStop(1, 'transparent');

        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Optional sharp flare core
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.05, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();

        ctx.restore();
      }
    }

    for (let i = 0; i < 50; i++) particles.push(new Particle());

    const render = () => {
      ctx.clearRect(0, 0, w, h);
      particles.forEach(p => {
        p.update();
        p.draw();
      });
      animationFrameId = requestAnimationFrame(render);
    };

    window.addEventListener('resize', resize);
    resize();
    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setStudentLoginMsg('');
    setStudentLoginError('');

    if (rollNo) {
      if (!/^\d{2}[A-Z]-\d{4}$/i.test(rollNo.trim())) {
        setStudentLoginError("Please enter a valid Roll No. format (e.g., 99F-0001)");
        return;
      }

      setIsSendingMagicLink(true);
      try {
        const res = await axios.post(`${API}/auth/student/login`, { rollNo });

        // REVERTED: Do not navigate directly. Wait for student to click email link.
        setStudentLoginMsg(`A login link has been emailed to ${res.data.sentTo}. Please check your inbox to access your dashboard.`);
        setRollNo('');
      } catch (err) {
        if (!err.response) {
          setStudentLoginError('Cannot connect to server. Please ensure the Backend Server is running...');
        } else {
          const errorMsg = err.response?.data?.error || 'Failed to send magic link.';
          const detailedMsg = err.response?.data?.details ? ` (${err.response.data.details})` : '';
          setStudentLoginError(errorMsg + detailedMsg);
        }
      } finally {
        setIsSendingMagicLink(false);
      }
    }
  };

  const handleTeacherLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    try {
      const res = await axios.post(`${API}/auth/teacher/login`, {
        email: teacherEmail,
        password: teacherPassword
      });

      if (res.data.role === 'admin') {
        sessionStorage.setItem('teacherEmail', res.data.email);
        navigate('/admin/dashboard');
      } else {
        sessionStorage.setItem('teacherEmail', res.data.email);
        sessionStorage.setItem('teacherName', res.data.fullName);
        navigate('/teacher/dashboard');
      }
    } catch (err) {
      if (!err.response) {
        setLoginError('Cannot connect to server. Please ensure the Backend Server is running...');
      } else {
        setLoginError(err.response?.data?.error || 'Login failed. Please check your credentials.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>
      {/* Smooth Floating Lights Background + Blobs */}
      <div className="home-bg-animation">
        <div className="bg-blobs">
          <div className="blob blob-1"></div>
          <div className="blob blob-2"></div>
          <div className="blob blob-3"></div>
        </div>
        <canvas ref={canvasRef} className="particles-canvas"></canvas>
      </div>

      {/* Navbar */}
      <nav style={{ padding: '32px 0', borderBottom: '1px solid var(--border-color)', position: 'relative', zIndex: 10, backdropFilter: 'blur(10px)' }}>
        <div className="container flex justify-between items-center">
          <div className="flex items-center gap-4 text-green animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <img src="/logo.svg" alt="FAST Logo" className="portal-logo" style={{ filter: 'drop-shadow(0 0 12px rgba(16, 185, 129, 0.4))' }} />
            <h1 className="text-3xl font-bold tracking-tighter font-outfit" style={{ background: 'linear-gradient(to right, #fff, #049c4bff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              FAST Academic Hub
            </h1>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header style={{ padding: '80px 0', textAlign: 'center', position: 'relative', zIndex: 10 }}>
        <div className="container">
          <div className="animate-fade-in" style={{ marginBottom: '80px', animationDelay: '0.2s' }}>
            <h2 className="text-5xl font-bold font-outfit" style={{ marginBottom: '24px', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              Elevate Your <span style={{ color: 'var(--primary-green)' }}>Academic</span> Experience.
            </h2>
            <p className="text-lg text-muted" style={{ maxWidth: '700px', margin: '0 auto', lineHeight: '1.7', fontSize: '1.1rem' }}>
              A state-of-the-art portal for the FAST community. Seamlessly track your progress, manage assessments, and communicate with instructors through a high-performance interface.
            </p>
          </div>

          <div className="home-cards-container" style={{ gap: '32px', paddingBottom: '60px' }}>

            {/* Student Login Card */}
            <div className="glass-panel-green animate-fade-in" style={{ animationDelay: '0.3s', padding: '48px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '24px', background: 'radial-gradient(circle at top left, rgba(16, 185, 129, 0.08), transparent)' }}>
              <div style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(16, 185, 129, 0.05))', width: '64px', height: '64px', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-green)', boxShadow: '0 0 20px rgba(16, 185, 129, 0.1)' }}>
                <GraduationCap size={36} />
              </div>
              <div>
                <h3 className="text-3xl font-bold font-outfit" style={{ marginBottom: '10px', letterSpacing: '-0.01em' }}>Student Access</h3>
                <p className="text-muted" style={{ fontSize: '0.95rem', lineHeight: 1.5 }}>Securely enter the portal using a magic link sent to your registered edu account.</p>
              </div>

              {studentLoginError && (
                <div style={{ background: 'rgba(239, 68, 68, 0.08)', color: '#ef4444', padding: '16px', borderRadius: '12px', fontSize: '0.9rem', border: '1px solid rgba(239, 68, 68, 0.2)', animation: 'fadeIn 0.3s ease' }}>
                  {studentLoginError}
                </div>
              )}
              {studentLoginMsg && (
                <div style={{ background: 'rgba(16, 185, 129, 0.08)', color: 'var(--primary-green)', padding: '16px', borderRadius: '12px', fontSize: '0.9rem', border: '1px solid var(--border-green)', animation: 'fadeIn 0.3s ease' }}>
                  {studentLoginMsg}
                </div>
              )}

              <form onSubmit={handleStudentLogin} className="flex flex-col gap-5">
                <input
                  type="text"
                  placeholder="Roll No (e.g. 99F-0001)"
                  className="input-main"
                  style={{ fontSize: '1rem' }}
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  disabled={isSendingMagicLink}
                  required
                />
                <button type="submit" className="btn-primary w-full" style={{ padding: '18px', fontSize: '1.1rem' }} disabled={isSendingMagicLink}>
                  {isSendingMagicLink ? 'Generating Link...' : <>Launch Portal <ArrowRight size={22} /></>}
                </button>
              </form>
            </div>

            {/* Teacher Login Card */}
            <div className="glass-panel animate-fade-in" style={{ animationDelay: '0.4s', padding: '48px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '24px', background: 'radial-gradient(circle at top right, rgba(59, 130, 246, 0.08), transparent)' }}>
              <div style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(59, 130, 246, 0.05))', width: '64px', height: '64px', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-blue)', boxShadow: '0 0 20px rgba(59, 130, 246, 0.1)' }}>
                <Presentation size={36} />
              </div>
              <div>
                <h3 className="text-3xl font-bold font-outfit" style={{ marginBottom: '10px', letterSpacing: '-0.01em' }}>Instructor Portal</h3>
                <p className="text-muted" style={{ fontSize: '0.95rem', lineHeight: 1.5 }}>Manage academic workflows, assess students, and handle queries efficiently.</p>
              </div>

              <form onSubmit={handleTeacherLogin} className="flex flex-col gap-5">
                {loginError && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.08)', color: '#ef4444', padding: '16px', borderRadius: '12px', fontSize: '0.9rem', border: '1px solid rgba(239, 68, 68, 0.2)', animation: 'fadeIn 0.3s ease' }}>
                    {loginError}
                  </div>
                )}
                <input
                  type="email"
                  placeholder="Instructor Email"
                  className="input-main"
                  style={{ fontSize: '1rem' }}
                  value={teacherEmail}
                  onChange={(e) => setTeacherEmail(e.target.value)}
                  required
                />
                <input
                  type="password"
                  placeholder="Credential Key"
                  className="input-main"
                  style={{ fontSize: '1rem' }}
                  value={teacherPassword}
                  onChange={(e) => setTeacherPassword(e.target.value)}
                  required
                />
                <button type="submit" className="btn-primary w-full" style={{ background: 'linear-gradient(135deg, var(--accent-blue), #2563EB)', color: '#fff', padding: '18px', fontSize: '1.1rem' }} disabled={isLoggingIn}>
                  {isLoggingIn ? 'Verifying...' : 'Instructor Login'} <ArrowRight size={22} />
                </button>
              </form>
            </div>

          </div>

          {/* Admin Access Link */}
          <div style={{ textAlign: 'center', marginTop: '80px', animationDelay: '0.5s' }} className="animate-fade-in">
            <a
              href="/admin/login"
              style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textDecoration: 'none', opacity: 0.5, letterSpacing: '0.1em', fontWeight: 600, transition: 'all 0.3s ease' }}
              onMouseOver={e => { e.target.style.opacity = 1; e.target.style.color = '#fff'; }}
              onMouseOut={e => { e.target.style.opacity = 0.5; e.target.style.color = 'var(--text-muted)'; }}
            >
              🔐
            </a>
          </div>

        </div>
      </header>
    </div>
  );
};


export default Home;
