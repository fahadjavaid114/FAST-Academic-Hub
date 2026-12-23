import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminLogin from './pages/AdminLogin';
import StudentDashboard from './pages/StudentDashboard';
import './index.css';

function App() {
  return (
    <Router>
      <div className="app-wrapper flex flex-col min-h-screen">
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/student/dashboard" element={<StudentDashboard />} />
          </Routes>
        </main>

        {/* Global Footer specifically requested */}
        <footer style={{ borderTop: '1px solid var(--border-color)', padding: '24px 0', marginTop: 'auto' }}>
          <div className="container text-center text-muted">
            <p><center><small>Developed by Numan Asghar</small></center></p>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;
