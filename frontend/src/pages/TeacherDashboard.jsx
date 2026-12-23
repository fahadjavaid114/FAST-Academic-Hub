import React, { useState, useEffect } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { Upload, BookOpen, MessageSquare, Plus, FileSpreadsheet, Trash2, LogOut, ArrowLeft, ArrowRight, UserPlus, Menu, Shield, Presentation } from 'lucide-react';

import API from '../apiConfig';

const TeacherDashboard = () => {
  console.log('TeacherDashboard initializing...');
  const teacherEmail = sessionStorage.getItem('teacherEmail') || '';
  const teacherName = sessionStorage.getItem('teacherName') || 'Teacher';
  const [activeTab, setActiveTab] = useState('courses');
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [newCourseName, setNewCourseName] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Manual add states
  const [manualRoll, setManualRoll] = useState('');
  const [manualName, setManualName] = useState('');
  const [newColumnName, setNewColumnName] = useState('');
  const [newTotalMarks, setNewTotalMarks] = useState('');
  const [editingCell, setEditingCell] = useState(null);
  const [editingTotal, setEditingTotal] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingColumnName, setEditingColumnName] = useState(null);

  // Queries
  const [queries, setQueries] = useState([]);
  const [replyText, setReplyText] = useState({});

  // Messages
  const [message, setMessage] = useState('');
  const [msgType, setMsgType] = useState('success');

  const showMsg = (text, type = 'success') => {
    setMessage(text);
    setMsgType(type);
    setTimeout(() => setMessage(''), 3000);
  };

  // Fetch courses
  const fetchCourses = async () => {
    try {
      const res = await axios.get(`${API}/courses/teacher/${teacherEmail}`);
      setCourses(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch queries
  const fetchQueries = async () => {
    try {
      const res = await axios.get(`${API}/queries/teacher/${teacherEmail}`);
      setQueries(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (teacherEmail) {
      fetchCourses();
      fetchQueries();
    }
  }, [teacherEmail]);

  // Refresh selected course data
  const refreshCourse = async (id) => {
    try {
      const res = await axios.get(`${API}/courses/${id}`);
      setSelectedCourse(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Create Course
  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/courses/create`, { courseName: newCourseName, teacherEmail, teacherName });
      setNewCourseName('');
      showMsg('Course created successfully!');
      fetchCourses();
    } catch (err) {
      showMsg(err.response?.data?.error || 'Failed to create course', 'error');
    }
  };

  // Delete Course
  const handleDeleteCourse = async (id) => {
    if (!window.confirm('Are you sure you want to delete this course and all its data?')) return;
    try {
      await axios.delete(`${API}/courses/${id}`);
      fetchCourses();
      if (selectedCourse?._id === id) setSelectedCourse(null);
      showMsg('Course deleted');
    } catch (err) {
      showMsg('Failed to delete', 'error');
    }
  };
  
  // Clear All Data
  const handleClearData = async () => {
    if (!window.confirm('WARNING: This will permanently delete ALL student marks and columns in this course. This cannot be undone. Are you sure?')) return;
    try {
      await axios.post(`${API}/courses/${selectedCourse._id}/clear`);
      refreshCourse(selectedCourse._id);
      showMsg('All course data cleared successfully');
    } catch (err) {
      showMsg('Failed to clear data', 'error');
    }
  };

  // Excel Upload & Auto-detect (Multi-sheet support)
  const handleExcelUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      
      let allStudents = [];
      let allMarksCols = new Set();

      // Process ALL sheets in the workbook
      workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

        if (rows.length === 0) return;

        // 1. Find the header row in this sheet
        let headerRowIndex = -1;
        let rollColIndex = -1;
        let nameColIndex = -1;

        const isRoll = (val) => /roll.?no|id|reg|arn|nu.?id/i.test(String(val));
        const isName = (val) => /name|student|full.?name/i.test(String(val));
        const isJunkHeader = (val) => /sr\.?|#|s\.?no|s.?no\.?|serial|clo|weight|instructor|date|eval|total.?wgt/i.test(String(val).trim());

        for (let i = 0; i < Math.min(rows.length, 30); i++) {
          const row = rows[i];
          const rIndex = row.findIndex(v => isRoll(String(v || '').trim()));
          const nIndex = row.findIndex(v => isName(String(v || '').trim()));
          
          if (rIndex !== -1) {
            headerRowIndex = i;
            rollColIndex = rIndex;
            nameColIndex = nIndex;
            break;
          }
        }

        if (headerRowIndex === -1) {
          console.log(`[EXCEL] Skipping sheet "${sheetName}": Roll No header not found.`);
          return; 
        }

        const numCols = rows[headerRowIndex].length;
        const sheetMarksCols = []; // Track column index -> detected name for THIS sheet

        // 2. Identify Marks columns for this sheet
        for (let j = 0; j < numCols; j++) {
          if (j === rollColIndex || j === nameColIndex) continue;

          // Find the best header name for column j
          let bestHeader = '';
          
          // Priority 1: Check the header row itself (where Roll No is)
          const rowHeader = String(rows[headerRowIndex][j] || '').trim();
          if (rowHeader !== '' && !isJunkHeader(rowHeader) && isNaN(Number(rowHeader))) {
             bestHeader = rowHeader;
          } else {
             // Priority 2: Search UP for a descriptive string
             for (let k = headerRowIndex - 1; k >= 0; k--) {
                const val = String(rows[k][j] || '').trim();
                if (val !== '' && !isJunkHeader(val) && isNaN(Number(val)) && val.length > 2) {
                   bestHeader = val;
                   break;
                }
             }
             // Priority 3: Fallback to the header row value even if it's numeric (if it's not junk)
             if (bestHeader === '' && rowHeader !== '' && !isJunkHeader(rowHeader)) {
                bestHeader = rowHeader;
             }
          }

          if (bestHeader !== '') {
             // Verify this column actually has data
             let hasData = false;
             for (let i = headerRowIndex + 1; i < rows.length; i++) {
                if (String(rows[i][j] || '').trim() !== '') {
                   hasData = true;
                   break;
                }
             }
             if (hasData) {
                sheetMarksCols.push({ index: j, name: bestHeader });
                allMarksCols.add(bestHeader);
             }
          }
        }

        console.log(`[EXCEL] Processing sheet "${sheetName}": Found ${sheetMarksCols.length} marks columns: ${sheetMarksCols.map(c => c.name).join(', ')}`);

        // 3. Extract data from this sheet
        for (let i = headerRowIndex + 1; i < rows.length; i++) {
          const row = rows[i];
          const rollNo = String(row[rollColIndex] || '').toUpperCase().trim();
          
          if (!rollNo || /total|average|mean|median|min|max|count|instructor|clo|weight/i.test(rollNo)) continue;

          let student = allStudents.find(s => s.rollNo === rollNo);
          if (!student) {
            student = {
              rollNo,
              name: nameColIndex !== -1 ? String(row[nameColIndex] || '').trim() : '',
              marks: {}
            };
            allStudents.push(student);
          }

          sheetMarksCols.forEach(col => {
            const val = String(row[col.index] || '').trim();
            if (val !== '') {
              student.marks[col.name] = val;
            }
          });
        }
      });

      if (allStudents.length === 0) {
        showMsg('No valid data found in any of the sheets.', 'error');
        return;
      }

      try {
        await axios.post(`${API}/courses/${selectedCourse._id}/upload`, {
          students: allStudents,
          columns: Array.from(allMarksCols),
        });
        refreshCourse(selectedCourse._id);
        showMsg(`Success! ${allStudents.length} students processed from ${workbook.SheetNames.length} sheets. ${allMarksCols.size} distinct assessment columns detected.`);
      } catch (err) {
        showMsg(err.response?.data?.error || 'Upload failed', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  // Add Column
  const handleAddColumn = async () => {
    if (!newColumnName.trim()) return;
    try {
      await axios.post(`${API}/courses/${selectedCourse._id}/column`, { 
        columnName: newColumnName.trim(),
        totalMarks: Number(newTotalMarks) || undefined
      });
      setNewColumnName('');
      setNewTotalMarks('');
      refreshCourse(selectedCourse._id);
      showMsg(`Column "${newColumnName}" added`);
    } catch (err) {
      showMsg(err.response?.data?.error || 'Failed', 'error');
    }
  };

  const handleUpdateTotalMarks = async (colName, total) => {
    try {
      await axios.put(`${API}/courses/${selectedCourse._id}/column/total-marks`, {
        columnName: colName,
        totalMarks: Number(total)
      });
      setEditingTotal(null);
      refreshCourse(selectedCourse._id);
      showMsg('Total marks updated');
    } catch (err) {
      showMsg('Failed to update total marks', 'error');
    }
  };

  // Add Student Manually
  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!manualRoll.trim()) return;
    try {
      await axios.post(`${API}/courses/${selectedCourse._id}/student`, {
        rollNo: manualRoll.toUpperCase().trim(),
        name: manualName.trim(),
        marks: {},
      });
      setManualRoll('');
      setManualName('');
      refreshCourse(selectedCourse._id);
      showMsg('Student added');
    } catch (err) {
      showMsg(err.response?.data?.error || 'Failed', 'error');
    }
  };

  // Delete Column
  const handleDeleteColumn = async (colName) => {
    if (!window.confirm(`Are you sure you want to delete the column "${colName}" and all marks in it?`)) return;
    try {
      await axios.delete(`${API}/courses/${selectedCourse._id}/column`, { data: { columnName: colName } });
      refreshCourse(selectedCourse._id);
      showMsg(`Column "${colName}" deleted`);
    } catch (err) {
      showMsg('Failed to delete column', 'error');
    }
  };

  // Rename Column
  const handleRenameColumn = async (oldName, newName) => {
    if (!newName.trim() || oldName === newName) {
      setEditingColumnName(null);
      return;
    }
    try {
      await axios.put(`${API}/courses/${selectedCourse._id}/column/rename`, { 
        oldName, 
        newName: newName.trim() 
      });
      setEditingColumnName(null);
      refreshCourse(selectedCourse._id);
      showMsg(`Column renamed to "${newName}"`);
    } catch (err) {
      showMsg(err.response?.data?.error || 'Failed to rename', 'error');
    }
  };

  // Delete Student Specific
  const handleDeleteStudent = async (rollNo) => {
    if (!window.confirm(`Are you sure you want to remove student ${rollNo} from this course?`)) return;
    try {
      await axios.delete(`${API}/courses/${selectedCourse._id}/student/${rollNo}`);
      refreshCourse(selectedCourse._id);
      showMsg(`Student ${rollNo} removed`);
    } catch (err) {
      showMsg('Failed to remove student', 'error');
    }
  };

  // Edit cell inline
  const saveCell = async (rollNo, colName) => {
    try {
      await axios.put(`${API}/courses/${selectedCourse._id}/student/${rollNo}`, {
        marks: { [colName]: editValue },
      });
      setEditingCell(null);
      refreshCourse(selectedCourse._id);
    } catch (err) {
      showMsg('Failed to update', 'error');
    }
  };

  // Reply to query
  const handleReply = async (queryId) => {
    try {
      await axios.put(`${API}/queries/${queryId}/reply`, {
        reply: replyText[queryId],
      });
      setReplyText({ ...replyText, [queryId]: '' });
      fetchQueries();
      showMsg('Reply sent');
    } catch (err) {
      showMsg('Failed to reply', 'error');
    }
  };

  // ==================== RENDER ====================
  return (
    <div className="dashboard-layout" style={{ backgroundColor: 'var(--bg-color)' }}>
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} style={{ borderRight: '1px solid var(--border-color)', background: 'rgba(13, 20, 37, 0.95)', backdropFilter: 'blur(20px)' }}>
        <div>
          <div className="flex items-center gap-3" style={{ marginBottom: '40px', padding: '0 12px' }}>
            <div style={{ background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))', width: '40px', height: '40px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
              <Presentation size={24} />
            </div>
            <h2 className="text-xl font-bold font-outfit tracking-tight">Faculty Hub</h2>
          </div>

          <div style={{ padding: '0 12px', marginBottom: '40px' }}>
            <p className="text-xs font-bold" style={{ color: 'var(--accent-blue)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px' }}>Active Session</p>
            <p className="text-lg font-bold font-outfit" style={{ color: 'white' }}>{teacherName}</p>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
             <button 
               onClick={() => { setActiveTab('courses'); setSelectedCourse(null); }}
               className={`sidebar-nav-item ${activeTab === 'courses' ? 'active' : ''}`}
               style={{ color: activeTab === 'courses' ? 'var(--accent-blue)' : '', background: activeTab === 'courses' ? 'rgba(59, 130, 246, 0.1)' : '' }}
             >
               <BookOpen size={20} /> Course Catalog
             </button>
             <button 
               onClick={() => setActiveTab('queries')}
               className={`sidebar-nav-item ${activeTab === 'queries' ? 'active' : ''}`}
               style={{ color: activeTab === 'queries' ? 'var(--accent-blue)' : '', background: activeTab === 'queries' ? 'rgba(59, 130, 246, 0.1)' : '' }}
             >
               <MessageSquare size={20} /> Query Inbox
               {queries.filter(q => q.status === 'Pending').length > 0 && (
                <span style={{ marginLeft: 'auto', background: '#ef4444', color: '#fff', borderRadius: '50%', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>
                  {queries.filter(q => q.status === 'Pending').length}
                </span>
              )}
             </button>
          </nav>
        </div>

        <button 
          onClick={() => { sessionStorage.clear(); window.location.href = '/'; }}
          className="sidebar-nav-item"
          style={{ marginTop: 'auto', color: '#ef4444' }}
        >
          <LogOut size={20} /> End Session
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-10 animate-fade-in" style={{ overflowX: 'auto', width: '100%', background: 'radial-gradient(circle at top right, rgba(59, 130, 246, 0.02), transparent)' }}>
        <button className="mobile-menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
          <Menu size={24} />
        </button>

        {/* Overlay for mobile sidebar */}
        {sidebarOpen && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(4px)' }} onClick={() => setSidebarOpen(false)} />
        )}

        {/* Notification */}
        {message && (
          <div style={{
            position: 'fixed', top: '24px', right: '24px', zIndex: 9999,
            padding: '16px 28px', borderRadius: '14px',
            background: msgType === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            color: msgType === 'success' ? 'var(--primary-green)' : '#ef4444',
            border: `1px solid ${msgType === 'success' ? 'var(--border-green)' : 'rgba(239, 68, 68, 0.2)'}`,
            backdropFilter: 'blur(12px)', fontSize: '0.95rem', fontWeight: 600,
            boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
            animation: 'fadeIn 0.4s ease'
          }}>
            {message}
          </div>
        )}

        {/* ==================== MY COURSES TAB ==================== */}
        {activeTab === 'courses' && !selectedCourse && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '48px' }}>
              <div>
                <h1 className="text-5xl font-bold font-outfit" style={{ marginBottom: '12px', letterSpacing: '-0.02em' }}>Academic Portfolio</h1>
                <p className="text-muted text-lg">Manage your courses, assessments, and student performance metrics.</p>
              </div>
            </div>

            {/* Create Course */}
            <div className="glass-panel" style={{ padding: '32px', marginBottom: '48px', maxWidth: '600px' }}>
               <h4 className="text-lg font-bold font-outfit" style={{ marginBottom: '20px' }}>Initialize New Course</h4>
               <form onSubmit={handleCreateCourse} className="flex gap-4">
                  <input
                    type="text"
                    className="input-main"
                    placeholder="e.g. Data Structures & Algorithms"
                    value={newCourseName}
                    onChange={(e) => setNewCourseName(e.target.value)}
                    required
                    style={{ marginBottom: 0, flex: 1 }}
                  />
                  <button type="submit" className="btn-primary" style={{ whiteSpace: 'nowrap', background: 'linear-gradient(135deg, var(--accent-blue), #2563EB)' }}>
                    <Plus size={20} /> Create Course
                  </button>
               </form>
            </div>

            {/* Course List */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '28px' }}>
              {courses.map(c => (
                <div key={c._id} className="glass-panel" style={{ padding: '36px', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}
                  onClick={() => { setSelectedCourse(c); refreshCourse(c._id); }}
                >
                  <div style={{ position: 'absolute', top: 0, right: 0, width: '120px', height: '120px', background: 'radial-gradient(circle at top right, rgba(59, 130, 246, 0.1), transparent)', pointerEvents: 'none' }}></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <BookOpen size={28} style={{ color: 'var(--accent-blue)' }} />
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); handleDeleteCourse(c._id); }}
                      style={{ background: 'none', border: 'none', color: '#ef4444', opacity: 0.4, cursor: 'pointer', padding: '8px' }}
                      onMouseOver={e => e.currentTarget.style.opacity = 1}
                      onMouseOut={e => e.currentTarget.style.opacity = 0.4}
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                  <h3 className="text-2xl font-bold font-outfit" style={{ marginBottom: '16px' }}>{c.courseName}</h3>
                  <div style={{ display: 'flex', gap: '16px', color: 'var(--text-dim)', fontSize: '0.9rem', fontWeight: 500 }}>
                     <span>{c.students?.length || 0} Students</span>
                     <span>•</span>
                     <span>{c.columns?.length || 0} Assessments</span>
                  </div>
                </div>
              ))}
              {courses.length === 0 && (
                <div style={{ gridColumn: '1/-1', padding: '60px', textAlign: 'center', color: 'var(--text-dim)', border: '1px dashed var(--border-color)', borderRadius: '20px' }}>
                   No courses detected in your portfolio.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== COURSE DETAIL VIEW ==================== */}
        {activeTab === 'courses' && selectedCourse && (
          <div className="animate-fade-in">
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '48px' }}>
              <button onClick={() => setSelectedCourse(null)}
                className="btn-secondary"
                style={{ width: '48px', height: '48px', padding: 0, borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ArrowRight size={20} style={{ transform: 'rotate(180deg)' }} />
              </button>
              <div>
                <h1 className="text-5xl font-bold font-outfit" style={{ letterSpacing: '-0.02em', marginBottom: '8px' }}>{selectedCourse.courseName}</h1>
                <div style={{ display: 'flex', gap: '16px', color: 'var(--text-dim)', fontSize: '0.95rem', fontWeight: 500 }}>
                   <span>{selectedCourse.students?.length || 0} Students Enrolled</span>
                   <span>•</span>
                   <span>{selectedCourse.columns?.length || 0} Assessment Tracks</span>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="glass-panel" style={{ padding: '32px', marginBottom: '32px', background: 'rgba(255,255,255,0.01)' }}>
              <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                {/* Excel Upload */}
                <div>
                  <label className="text-xs font-bold" style={{ display: 'block', marginBottom: '10px', color: 'var(--text-dim)', letterSpacing: '0.05em' }}>DATA IMPORT</label>
                  <label className="btn-secondary" style={{
                    display: 'inline-flex', alignItems: 'center', gap: '10px',
                    borderRadius: '12px', cursor: 'pointer',
                    background: 'rgba(16, 185, 129, 0.05)', borderColor: 'var(--border-green)', color: 'var(--primary-green)'
                  }}>
                    <FileSpreadsheet size={18} /> Upload Excel
                    <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelUpload} style={{ display: 'none' }} />
                  </label>
                </div>

                <div style={{ width: '1px', height: '40px', background: 'var(--border-color)', margin: '0 8px' }}></div>

                {/* Add Column */}
                <div>
                  <label className="text-xs font-bold" style={{ display: 'block', marginBottom: '10px', color: 'var(--text-dim)', letterSpacing: '0.05em' }}>NEW ASSESSMENT</label>
                  <div className="flex gap-2">
                    <input
                      type="text" className="input-main" placeholder="Title"
                      value={newColumnName} onChange={e => setNewColumnName(e.target.value)}
                      style={{ marginBottom: 0, width: '150px' }}
                    />
                    <input
                      type="number" className="input-main" placeholder="Total"
                      value={newTotalMarks} onChange={e => setNewTotalMarks(e.target.value)}
                      style={{ marginBottom: 0, width: '80px' }}
                    />
                    <button onClick={handleAddColumn} className="btn-primary" style={{ padding: '12px', background: 'var(--accent-blue)' }}>
                      <Plus size={18} />
                    </button>
                  </div>
                </div>

                <div style={{ width: '1px', height: '40px', background: 'var(--border-color)', margin: '0 8px' }}></div>

                {/* Add Student */}
                <form onSubmit={handleAddStudent} style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                  <div>
                    <label className="text-xs font-bold" style={{ display: 'block', marginBottom: '10px', color: 'var(--text-dim)', letterSpacing: '0.05em' }}>QUICK ADD STUDENT</label>
                    <div className="flex gap-2">
                      <input type="text" className="input-main" placeholder="Roll No" value={manualRoll}
                        onChange={e => setManualRoll(e.target.value)} required style={{ marginBottom: 0, width: '140px' }} />
                      <input type="text" className="input-main" placeholder="Full Name" value={manualName}
                        onChange={e => setManualName(e.target.value)} style={{ marginBottom: 0, width: '180px' }} />
                      <button type="submit" className="btn-primary" style={{ padding: '12px', background: 'var(--accent-purple)' }}>
                        <UserPlus size={18} />
                      </button>
                    </div>
                  </div>
                </form>

                {/* Search Bar */}
                <div style={{ marginLeft: 'auto', minWidth: '240px' }}>
                   <label className="text-xs font-bold" style={{ display: 'block', marginBottom: '10px', color: 'var(--text-dim)', letterSpacing: '0.05em' }}>LIVE SEARCH</label>
                   <div style={{ position: 'relative' }}>
                      <input 
                        type="text" 
                        className="input-main" 
                        placeholder="Filter by roll number..." 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        style={{ marginBottom: 0, width: '100%', paddingLeft: '44px' }}
                      />
                      <Shield size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                   </div>
                </div>

                {/* Clear Data Button */}
                <button 
                  onClick={handleClearData} 
                  className="btn-secondary" 
                  style={{ borderColor: 'rgba(239, 68, 68, 0.3)', color: '#ef4444', background: 'rgba(239, 68, 68, 0.02)', padding: '12px 20px', borderRadius: '12px' }}
                >
                  <Trash2 size={18} /> Reset Database
                </button>
              </div>
            </div>

            {/* Data Table */}
            <div className="glass-panel no-hover" style={{ padding: 0, overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '14px 16px', textAlign: 'left', whiteSpace: 'nowrap' }}>#</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', whiteSpace: 'nowrap' }}>Roll No</th>
                    <th style={{ padding: '14px 16px', textAlign: 'left', whiteSpace: 'nowrap' }}>Name</th>
                    {(selectedCourse.columns || []).map(col => (
                      <th key={col} style={{ padding: '14px 16px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', position: 'relative', minWidth: '100px' }}>
                          
                          {editingColumnName === col ? (
                             <input
                               type="text" autoFocus
                               className="input-main"
                               style={{ width: '100px', padding: '4px', fontSize: '0.8rem', textAlign: 'center', marginBottom: 0 }}
                               value={editValue}
                               onChange={e => setEditValue(e.target.value)}
                               onBlur={() => handleRenameColumn(col, editValue)}
                               onKeyDown={e => e.key === 'Enter' && handleRenameColumn(col, editValue)}
                             />
                          ) : (
                             <div className="flex items-center gap-1 group">
                                <span 
                                  style={{ fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer' }}
                                  onClick={() => { setEditingColumnName(col); setEditValue(col); }}
                                  title="Click to rename"
                                >
                                   {col}
                                </span>
                             </div>
                          )}
                          
                          {editingTotal === col ? (
                            <input
                              type="number" autoFocus
                              className="input-main"
                              style={{ width: '60px', padding: '4px', fontSize: '0.8rem', textAlign: 'center', marginBottom: 0 }}
                              value={editValue}
                              onChange={e => setEditValue(e.target.value)}
                              onBlur={() => handleUpdateTotalMarks(col, editValue)}
                              onKeyDown={e => e.key === 'Enter' && handleUpdateTotalMarks(col, editValue)}
                            />
                          ) : (
                            <span 
                              onClick={() => { setEditingTotal(col); setEditValue(selectedCourse.columnTotalMarks?.[col] || ''); }}
                              style={{ fontSize: '0.75rem', color: 'var(--primary-green)', cursor: 'pointer', opacity: 0.8 }}
                              title="Click to edit total marks"
                            >
                              Total: {selectedCourse.columnTotalMarks?.[col] || '—'}
                            </span>
                          )}

                          <button 
                            onClick={() => handleDeleteColumn(col)}
                            style={{ 
                              background: 'rgba(239, 68, 68, 0.1)', 
                              border: '1px solid rgba(239, 68, 68, 0.2)', 
                              color: '#ef4444', 
                              borderRadius: '4px',
                              cursor: 'pointer', 
                              padding: '2px 6px',
                              fontSize: '0.65rem',
                              marginTop: '4px'
                            }}
                            title="Delete Column"
                          >
                            Delete
                          </button>
                        </div>
                      </th>
                    ))}
                    <th style={{ padding: '14px 16px', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedCourse.students || []).length === 0 ? (
                    <tr>
                      <td colSpan={3 + (selectedCourse.columns?.length || 0)} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No students yet. Upload an Excel file or add students manually.
                      </td>
                    </tr>
                  ) : (
                    (selectedCourse.students || [])
                      .filter(s => s.rollNo.includes(searchTerm.toUpperCase().trim()))
                      .map((student, idx) => (
                      <tr key={student.rollNo} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>{idx + 1}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 600 }}>{student.rollNo}</td>
                        <td style={{ padding: '12px 16px' }}>{student.name}</td>
                        {(selectedCourse.columns || []).map(col => {
                          const val = student.marks?.[col] ?? '';
                          const isEditing = editingCell === `${student.rollNo}-${col}`;
                          return (
                            <td key={col} style={{ padding: '6px 8px', textAlign: 'center' }}>
                              {isEditing ? (
                                <input
                                  type="text"
                                  autoFocus
                                  value={editValue}
                                  onChange={e => setEditValue(e.target.value)}
                                  onBlur={() => saveCell(student.rollNo, col)}
                                  onKeyDown={e => { if (e.key === 'Enter') saveCell(student.rollNo, col); }}
                                  style={{
                                    width: '70px', padding: '6px', textAlign: 'center',
                                    background: 'rgba(0,168,107,0.1)', border: '1px solid var(--primary-green)',
                                    borderRadius: '6px', color: '#fff', outline: 'none',
                                  }}
                                />
                              ) : (
                                <span
                                  onClick={() => { setEditingCell(`${student.rollNo}-${col}`); setEditValue(String(val)); }}
                                  style={{
                                    display: 'inline-block', minWidth: '50px', padding: '6px 10px',
                                    borderRadius: '6px', cursor: 'pointer',
                                    background: val !== '' ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.01)',
                                    color: val !== '' ? '#fff' : 'var(--text-muted)',
                                  }}
                                  title="Click to edit"
                                >
                                  {val !== '' ? val : '—'}
                                </span>
                              )}
                            </td>
                          );
                        })}
                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                           <button 
                             onClick={() => handleDeleteStudent(student.rollNo)}
                             style={{ background: 'none', border: 'none', color: '#ef4444', opacity: 0.5, cursor: 'pointer' }}
                             onMouseOver={e => e.currentTarget.style.opacity = 1}
                             onMouseOut={e => e.currentTarget.style.opacity = 0.5}
                           >
                              <Trash2 size={16} />
                           </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {selectedCourse.students?.length > 0 && (
                  <tfoot>
                    <tr style={{ background: 'rgba(255,255,255,0.05)', fontWeight: 'bold', borderTop: '2px solid var(--border-color)' }}>
                      <td colSpan={3} style={{ padding: '14px 16px', textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.8rem' }}>STATS (AVG / MAX / MIN)</td>
                      {(selectedCourse.columns || []).map(col => {
                        const stat = selectedCourse.statistics?.[col] || { avg: 0, max: 0, min: 0 };
                        return (
                          <td key={col} style={{ padding: '14px 16px', textAlign: 'center', fontSize: '0.8rem' }}>
                            <div style={{ color: 'var(--primary-green)', marginBottom: '2px' }}>A: {stat.avg}</div>
                            <div style={{ color: '#fff', marginBottom: '2px' }}>↑: {stat.max}</div>
                            <div style={{ color: '#ef4444' }}>↓: {stat.min}</div>
                          </td>
                        );
                      })}
                      <td></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {/* ==================== QUERIES TAB ==================== */}
        {activeTab === 'queries' && (
          <div className="animate-fade-in">
            <h1 className="text-3xl font-bold" style={{ marginBottom: '8px' }}>Student Queries</h1>
            <p className="text-muted" style={{ marginBottom: '32px' }}>Review and respond to student concerns</p>

            {queries.length === 0 ? (
              <div className="glass-panel text-center" style={{ padding: '48px', color: 'var(--text-muted)' }}>
                No queries received yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '800px' }}>
                {queries.map(q => (
                  <div key={q._id} className="glass-panel" style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div>
                        <span className="font-bold">{q.rollNo}</span>
                        <span className="text-muted" style={{ marginLeft: '12px' }}>{q.courseName}</span>
                      </div>
                      <span style={{ fontSize: '0.8rem', padding: '4px 10px', borderRadius: '6px', background: q.status === 'Resolved' ? 'rgba(0,168,107,0.15)' : 'rgba(234,179,8,0.15)', color: q.status === 'Resolved' ? 'var(--primary-green)' : '#eab308' }}>
                        {q.status}
                      </span>
                    </div>
                    <div style={{ background: 'rgba(0,0,0,0.2)', padding: '14px', borderRadius: '8px', marginBottom: '16px' }}>
                      <p>{q.message}</p>
                    </div>
                    {q.reply ? (
                      <div style={{ borderLeft: '3px solid var(--primary-green)', paddingLeft: '14px' }}>
                        <p className="text-sm text-muted" style={{ marginBottom: '4px' }}>Your Reply:</p>
                        <p>{q.reply}</p>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text" className="input-main" placeholder="Type your reply..."
                          value={replyText[q._id] || ''}
                          onChange={(e) => setReplyText({ ...replyText, [q._id]: e.target.value })}
                          style={{ marginBottom: 0, flex: 1 }}
                        />
                        <button onClick={() => handleReply(q._id)} className="btn-primary" style={{ padding: '10px 20px' }}>
                          Reply
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default TeacherDashboard;
