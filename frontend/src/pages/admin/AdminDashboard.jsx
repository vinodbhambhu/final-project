import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/admin',           label: 'Overview' },
  { to: '/admin/approvals', label: 'Teacher Approvals' },
  { to: '/admin/users',     label: 'Users' },
  { to: '/admin/teachers',  label: 'Teachers' },
  { to: '/admin/classes',   label: 'Classes' },
  { to: '/admin/students',  label: 'Students' },
  { to: '/admin/logs',      label: 'Activity Log' },
];

// ── Overview ──────────────────────────────────────────────────
function Overview() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get('/admin/stats').then(r => setStats(r.data)); }, []);
  if (!stats) return <p className="text-gray-400">Loading…</p>;
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Overview</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Approved teachers', value: stats.teachers },
          { label: 'Students',          value: stats.students },
          { label: 'Active tasks',       value: stats.activeTasks },
          { label: 'Pending approvals',  value: stats.pendingTeachers, warn: stats.pendingTeachers > 0 },
        ].map(s => (
          <div key={s.label} className="card">
            <p className="text-xs text-gray-400 mb-1">{s.label}</p>
            <p className={`text-3xl font-semibold ${s.warn ? 'text-amber-600' : 'text-gray-900'}`}>{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Teacher Approvals ─────────────────────────────────────────
function Approvals() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get('/admin/pending-teachers').then(r => { setTeachers(r.data); setLoading(false); });
  }, []);
  const handle = async (id, status) => {
    try {
      await api.patch(`/admin/users/${id}/status`, { status });
      setTeachers(prev => prev.filter(t => t._id !== id));
      toast.success(`Teacher ${status}`);
    } catch { toast.error('Action failed'); }
  };
  if (loading) return <p className="text-gray-400">Loading…</p>;
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Teacher Approvals</h2>
      {teachers.length === 0 ? (
        <div className="card text-center text-gray-400 py-12">No pending approvals</div>
      ) : (
        <div className="card divide-y divide-gray-50">
          {teachers.map(t => (
            <div key={t._id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-medium text-sm">
                  {t.name[0]}
                </div>
                <div>
                  <p className="font-medium text-sm">{t.name}</p>
                  <p className="text-xs text-gray-400">{t.email} {t.subject && `· ${t.subject}`}</p>
                  <p className="text-xs text-gray-300">{new Date(t.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handle(t._id, 'approved')} className="btn-primary text-xs px-3 py-1.5">Approve</button>
                <button onClick={() => handle(t._id, 'rejected')} className="btn-danger text-xs px-3 py-1.5">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Users ─────────────────────────────────────────────────────
function Users() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [role, setRole]     = useState('');
  useEffect(() => {
    api.get('/admin/users', { params: { search, role } }).then(r => setUsers(r.data));
  }, [search, role]);
  const toggle = async (u) => {
    const status = u.status === 'approved' ? 'inactive' : 'approved';
    try {
      await api.patch(`/admin/users/${u._id}/status`, { status });
      setUsers(prev => prev.map(x => x._id === u._id ? { ...x, status } : x));
      toast.success(`User ${status}`);
    } catch { toast.error('Failed'); }
  };
  const badgeClass = (s) => ({ approved: 'badge-approved', pending: 'badge-pending', rejected: 'badge-rejected', inactive: 'badge-inactive' }[s] || 'badge-inactive');
  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">All Users</h2>
      <div className="flex gap-3 mb-4">
        <input className="input max-w-xs" placeholder="Search by name or email…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="input w-36" value={role} onChange={e => setRole(e.target.value)}>
          <option value="">All roles</option>
          <option value="teacher">Teacher</option>
          <option value="student">Student</option>
        </select>
      </div>
      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>{['Name','Role','Class','Status','Action'].map(h => (
              <th key={h} className="text-left px-4 py-3 text-xs text-gray-500 font-medium">{h}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map(u => (
              <tr key={u._id} className="hover:bg-gray-50/50">
                <td className="px-4 py-3"><p className="font-medium">{u.name}</p><p className="text-xs text-gray-400">{u.email}</p></td>
                <td className="px-4 py-3 capitalize text-gray-600">{u.role}</td>
                <td className="px-4 py-3 text-gray-500">{u.class?.name || '—'}</td>
                <td className="px-4 py-3"><span className={badgeClass(u.status)}>{u.status}</span></td>
                <td className="px-4 py-3">
                  {u.role !== 'admin' && (
                    <button onClick={() => toggle(u)} className={`text-xs px-2 py-1 rounded ${u.status === 'approved' ? 'text-red-500 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}>
                      {u.status === 'approved' ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <p className="text-center text-gray-400 py-8">No users found</p>}
      </div>
    </div>
  );
}

// ── Classes ───────────────────────────────────────────────────
// Shows all 12 classes. Admin can click a class to expand it,
// see its subjects, and assign a teacher to each subject.
function Classes() {
  const [classes, setClasses]         = useState([]);
  const [teachers, setTeachers]       = useState([]);
  const [expandedClass, setExpanded]  = useState(null);
  const [assigning, setAssigning]     = useState({}); // { subject: { teacherId } }
  const [saving, setSaving]           = useState(false);

  const load = async () => {
    const [cRes, tRes] = await Promise.all([
      api.get('/admin/classes'),
      api.get('/admin/teachers'),
    ]);
    setClasses(cRes.data);
    setTeachers(tRes.data);
  };

  useEffect(() => { load(); }, []);

  const openClass = (cls) => {
    if (expandedClass?._id === cls._id) { setExpanded(null); return; }
    setExpanded(cls);
    // Pre-fill current assignments
    const map = {};
    (cls.teacherAssignments || []).forEach(a => {
      map[a.subject] = a.teacher?._id || '';
    });
    setAssigning(map);
  };

  const handleAssign = async (classId, subject, teacherId) => {
    if (!teacherId) return;
    setSaving(true);
    try {
      const updated = await api.post(`/admin/classes/${classId}/assign-teacher`, { teacherId, subject });
      toast.success(`${subject} → teacher assigned`);
      setClasses(prev => prev.map(c => c._id === classId ? updated.data : c));
      // update expanded ref too
      setExpanded(updated.data);
      const map = {};
      (updated.data.teacherAssignments || []).forEach(a => { map[a.subject] = a.teacher?._id || ''; });
      setAssigning(map);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (classId, subject) => {
    try {
      await api.delete(`/admin/classes/${classId}/assign-teacher`, { data: { subject } });
      toast.success('Assignment removed');
      load();
      setExpanded(prev => prev ? { ...prev, teacherAssignments: (prev.teacherAssignments || []).filter(a => a.subject !== subject) } : null);
      setAssigning(prev => { const n = { ...prev }; delete n[subject]; return n; });
    } catch { toast.error('Failed to remove'); }
  };

  const getAssignedTeacher = (cls, subject) => {
    const a = (cls.teacherAssignments || []).find(a => a.subject === subject);
    return a?.teacher || null;
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">Classes (1–12)</h2>
      <p className="text-sm text-gray-500 mb-6">Click a class to assign teachers to its subjects.</p>

      <div className="space-y-3">
        {classes.map(cls => {
          const isOpen = expandedClass?._id === cls._id;
          const assignedCount = (cls.teacherAssignments || []).length;
          const totalSubjects = (cls.subjects || []).length;

          return (
            <div key={cls._id} className="border border-gray-200 rounded-xl overflow-hidden bg-white">
              {/* Class Row */}
              <button
                onClick={() => openClass(cls)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                    {cls.classNumber}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{cls.name}</p>
                    <p className="text-xs text-gray-400">{cls.studentCount} students · {totalSubjects} subjects</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    assignedCount === totalSubjects ? 'bg-green-100 text-green-700' :
                    assignedCount > 0              ? 'bg-amber-100 text-amber-700' :
                                                    'bg-gray-100 text-gray-500'
                  }`}>
                    {assignedCount}/{totalSubjects} teachers
                  </span>
                  <svg className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {/* Expanded Subject List */}
              {isOpen && (
                <div className="border-t border-gray-100 divide-y divide-gray-50">
                  {(cls.subjects || []).map(subject => {
                    const current = getAssignedTeacher(expandedClass, subject);
                    const localVal = assigning[subject] || '';

                    return (
                      <div key={subject} className="flex items-center gap-4 px-5 py-3 bg-gray-50/50">
                        {/* Subject name */}
                        <div className="w-44 shrink-0">
                          <p className="text-sm font-medium text-gray-800">{subject}</p>
                          {current ? (
                            <p className="text-xs text-green-600 mt-0.5">✓ {current.name}</p>
                          ) : (
                            <p className="text-xs text-gray-400 mt-0.5">No teacher yet</p>
                          )}
                        </div>

                        {/* Teacher picker */}
                        <select
                          className="input flex-1 text-sm"
                          value={localVal}
                          onChange={e => setAssigning(prev => ({ ...prev, [subject]: e.target.value }))}
                        >
                          <option value="">— Select teacher —</option>
                          {teachers.map(t => (
                            <option key={t._id} value={t._id}>{t.name} {t.subject ? `(${t.subject})` : ''}</option>
                          ))}
                        </select>

                        {/* Assign button */}
                        <button
                          disabled={!localVal || saving}
                          onClick={() => handleAssign(cls._id, subject, localVal)}
                          className="btn-primary text-xs px-3 py-2 shrink-0 disabled:opacity-50"
                        >
                          {saving ? '…' : 'Assign'}
                        </button>

                        {/* Remove button */}
                        {current && (
                          <button
                            onClick={() => handleRemove(cls._id, subject)}
                            className="text-xs text-red-500 hover:text-red-700 shrink-0 px-2"
                            title="Remove teacher"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {classes.length === 0 && (
          <div className="card text-center text-gray-400 py-12">
            Loading classes… (they are seeded automatically on server start)
          </div>
        )}
      </div>
    </div>
  );
}

// ── Students ──────────────────────────────────────────────────
function Students() {
  const [classes, setClasses]         = useState([]);
  const [students, setStudents]       = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [loading, setLoading]         = useState(false);

  const load = async () => {
    const [cRes, sRes] = await Promise.all([
      api.get('/admin/classes'),
      api.get('/admin/users', { params: { role: 'student', status: 'approved' } }),
    ]);
    setClasses(cRes.data);
    setStudents(sRes.data);
  };
  useEffect(() => { load(); }, []);

  const assignStudent = async (e) => {
    e.preventDefault();
    if (!selectedClass || !selectedStudent) return toast.error('Select both class and student');
    setLoading(true);
    try {
      await api.patch(`/admin/users/${selectedStudent}/assign-class`, { classId: selectedClass });
      toast.success('Student assigned to class');
      setSelectedStudent('');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  const classStudents = students.filter(s => s.class?._id === selectedClass);

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Manage Students</h2>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="card md:col-span-1">
          <h3 className="font-medium mb-4">Assign Student to Class</h3>
          <form onSubmit={assignStudent} className="space-y-3">
            <select className="input" value={selectedClass} onChange={e => { setSelectedClass(e.target.value); setSelectedStudent(''); }} required>
              <option value="">Select class…</option>
              {classes.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            {selectedClass && (
              <select className="input" value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)} required>
                <option value="">Select student…</option>
                {students.filter(s => !s.class || s.class._id !== selectedClass).map(s => (
                  <option key={s._id} value={s._id}>{s.name} ({s.email})</option>
                ))}
              </select>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Assigning…' : 'Assign Student'}
            </button>
          </form>
        </div>
        <div className="card md:col-span-2">
          <h3 className="font-medium mb-4">{selectedClass ? classes.find(c => c._id === selectedClass)?.name : 'Select a class'}</h3>
          {selectedClass ? (
            classStudents.length > 0 ? (
              <div className="space-y-2">
                {classStudents.map(s => (
                  <div key={s._id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <div><p className="font-medium text-sm">{s.name}</p><p className="text-xs text-gray-400">{s.email}</p></div>
                    <span className="text-xs text-gray-400">{new Date(s.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            ) : <p className="text-center text-gray-400 py-8">No students in this class yet</p>
          ) : <p className="text-center text-gray-400 py-8">Select a class to view students</p>}
        </div>
      </div>
      <div className="mt-6 card">
        <h3 className="font-medium mb-4">All Classes</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {classes.map(c => (
            <div key={c._id} onClick={() => setSelectedClass(c._id)}
              className={`p-3 rounded-lg border cursor-pointer transition ${selectedClass === c._id ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
              <p className="font-semibold text-sm">{c.name}</p>
              <p className="text-xs text-blue-600 mt-0.5">{c.studentCount} students</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Teachers ──────────────────────────────────────────────────
function Teachers() {
  const [teachers, setTeachers]           = useState([]);
  const [classes, setClasses]             = useState([]);
  const [selectedTeacher, setSelected]    = useState(null);
  const [form, setForm]                   = useState({ subject: '', classIds: [] });
  const [loading, setLoading]             = useState(false);

  const load = async () => {
    const [tRes, cRes] = await Promise.all([
      api.get('/admin/teachers'),
      api.get('/admin/classes'),
    ]);
    setTeachers(tRes.data);
    setClasses(cRes.data);
  };
  useEffect(() => { load(); }, []);

  const select = async (t) => {
    setSelected(t);
    const { data } = await api.get(`/admin/teachers/${t._id}`);
    setForm({ subject: data.subject || '', classIds: data.classes?.map(c => c._id) || [] });
  };

  const toggleClass = (id) => setForm(p => ({
    ...p, classIds: p.classIds.includes(id) ? p.classIds.filter(x => x !== id) : [...p.classIds, id],
  }));

  const save = async () => {
    setLoading(true);
    try {
      if (form.subject) await api.patch(`/admin/teachers/${selectedTeacher._id}/subject`, { subject: form.subject });
      await api.patch(`/admin/teachers/${selectedTeacher._id}/classes`, { classIds: form.classIds });
      toast.success('Updated');
      load(); setSelected(null);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Manage Teachers</h2>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="card md:col-span-1">
          <h3 className="font-medium mb-4">Approved Teachers</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {teachers.length > 0 ? teachers.map(t => (
              <button key={t._id} onClick={() => select(t)}
                className={`w-full text-left p-3 rounded-lg transition ${selectedTeacher?._id === t._id ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50 border border-gray-100'}`}>
                <p className="font-medium text-sm">{t.name}</p>
                <p className="text-xs text-gray-400">{t.email}</p>
                {t.subject && <p className="text-xs text-blue-600 mt-1">{t.subject}</p>}
              </button>
            )) : <p className="text-center text-gray-400 py-8">No approved teachers</p>}
          </div>
        </div>
        <div className="card md:col-span-2">
          {selectedTeacher ? (
            <div className="space-y-5">
              <div>
                <h3 className="font-medium">{selectedTeacher.name}</h3>
                <p className="text-sm text-gray-500">{selectedTeacher.email}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <input className="input" placeholder="e.g. Mathematics" value={form.subject}
                  onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Assigned Classes</label>
                <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto border border-gray-200 rounded-lg p-3">
                  {classes.map(c => (
                    <label key={c._id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                      <input type="checkbox" checked={form.classIds.includes(c._id)} onChange={() => toggleClass(c._id)} className="rounded" />
                      <span className="text-sm">{c.name}</span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-1">{form.classIds.length} class(es) selected</p>
              </div>
              <div className="flex gap-2">
                <button onClick={save} disabled={loading} className="btn-primary flex-1">{loading ? 'Saving…' : 'Save Changes'}</button>
                <button onClick={() => setSelected(null)} className="btn-secondary flex-1">Cancel</button>
              </div>
            </div>
          ) : (
            <p className="text-center text-gray-400 py-12">Select a teacher to manage assignments</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Activity Log ──────────────────────────────────────────────
function Logs() {
  const [logs, setLogs] = useState([]);
  useEffect(() => { api.get('/admin/logs').then(r => setLogs(r.data)); }, []);
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Activity Log</h2>
      <div className="card divide-y divide-gray-50">
        {logs.map(l => (
          <div key={l._id} className="flex items-start justify-between py-3 first:pt-0 last:pb-0">
            <div>
              <p className="text-sm font-medium">{l.action}</p>
              {l.details && <p className="text-xs text-gray-400">{l.details}</p>}
              <p className="text-xs text-gray-300">{l.actorName}</p>
            </div>
            <p className="text-xs text-gray-300 shrink-0 ml-4">{new Date(l.createdAt).toLocaleString()}</p>
          </div>
        ))}
        {logs.length === 0 && <p className="text-center text-gray-400 py-8">No activity yet</p>}
      </div>
    </div>
  );
}

// ── Root ──────────────────────────────────────────────────────
export default function AdminDashboard() {
  return (
    <Layout navItems={navItems} title="Admin">
      <Routes>
        <Route index            element={<Overview />} />
        <Route path="approvals" element={<Approvals />} />
        <Route path="users"     element={<Users />} />
        <Route path="teachers"  element={<Teachers />} />
        <Route path="classes"   element={<Classes />} />
        <Route path="students"  element={<Students />} />
        <Route path="logs"      element={<Logs />} />
      </Routes>
    </Layout>
  );
}
