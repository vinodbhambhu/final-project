import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  FiBook,
  FiFileText,
  FiCheckCircle,
  FiClock,
  FiAlertCircle,
  FiFilter,
  FiDownload,
  FiSend,
  FiCalendar,
  FiChevronRight,
  FiArrowLeft,
  FiUser,
} from 'react-icons/fi';

const navItems = [{ to: '/student', label: 'Dashboard', icon: FiBook }];

// ── Subject Card ──────────────────────────────────────────────
function SubjectCard({ subject, teacher, taskCount, onClick }) {
  const colors = [
    'from-blue-500 to-blue-600',
    'from-purple-500 to-purple-600',
    'from-green-500 to-green-600',
    'from-orange-500 to-orange-600',
    'from-pink-500 to-pink-600',
    'from-teal-500 to-teal-600',
    'from-red-500 to-red-600',
    'from-indigo-500 to-indigo-600',
  ];
  // Pick a consistent color based on subject name
  const colorIdx = subject.charCodeAt(0) % colors.length;

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition cursor-pointer group overflow-hidden relative"
    >
      <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b ${colors[colorIdx]}`} />
      <div className="flex items-start justify-between pl-3">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition mb-1">
            {subject}
          </h3>
          {teacher ? (
            <p className="text-sm text-gray-500 flex items-center gap-1">
              <FiUser size={12} />
              {teacher.name}
            </p>
          ) : (
            <p className="text-sm text-gray-400 italic">No teacher assigned</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
            taskCount > 0 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
          }`}>
            {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
          </span>
          <FiChevronRight size={18} className="text-gray-400 group-hover:text-blue-600 transition" />
        </div>
      </div>
    </div>
  );
}

// ── Task List for a Subject ───────────────────────────────────
function SubjectTasksView({ cls, subject, onBack }) {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.get(`/student/subjects/${encodeURIComponent(subject)}/tasks`)
      .then(r => setTasks(r.data))
      .catch(() => toast.error('Failed to load tasks'))
      .finally(() => setLoading(false));
  }, [subject]);

  const formatDate = (date) =>
    new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const getDaysUntilDue = (dueDate) => {
    const diff = Math.ceil((new Date(dueDate) - new Date()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const getTaskStatus = (task) => {
    if (!task.mySubmission) {
      return new Date(task.dueDate) < new Date() ? 'overdue' : 'pending';
    }
    return task.mySubmission.status === 'graded' ? 'graded' : 'submitted';
  };

  const filtered = tasks.filter(task => {
    const status = getTaskStatus(task);
    if (filter === 'all') return true;
    return status === filter;
  });

  const stats = {
    total: tasks.length,
    submitted: tasks.filter(t => t.mySubmission).length,
    pending: tasks.filter(t => !t.mySubmission && new Date(t.dueDate) >= new Date()).length,
    overdue: tasks.filter(t => !t.mySubmission && new Date(t.dueDate) < new Date()).length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition font-medium"
        >
          <FiArrowLeft size={18} /> Back
        </button>
        <div className="h-6 w-px bg-gray-300" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{subject}</h1>
          <p className="text-sm text-gray-500">{cls?.name}</p>
        </div>
      </div>

      {/* Mini Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: stats.total, color: 'text-gray-900', bg: 'bg-gray-50' },
          { label: 'Submitted', value: stats.submitted, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Pending', value: stats.pending, color: 'text-yellow-600', bg: 'bg-yellow-50' },
          { label: 'Overdue', value: stats.overdue, color: 'text-red-600', bg: 'bg-red-50' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-lg p-4 border border-gray-100`}>
            <p className="text-xs text-gray-500">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color} mt-1`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'pending', 'submitted', 'overdue'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition capitalize ${
              filter === f
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {f === 'all' ? `All (${stats.total})` : `${f.charAt(0).toUpperCase() + f.slice(1)} (${stats[f] ?? 0})`}
          </button>
        ))}
      </div>

      {/* Task Cards */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-lg p-12 text-center border border-gray-200">
          <FiFileText size={48} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">No {filter !== 'all' ? filter : ''} tasks for {subject}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(task => {
            const status = getTaskStatus(task);
            const days = getDaysUntilDue(task.dueDate);
            return (
              <div
                key={task._id}
                onClick={() => navigate(`/tasks/${task._id}`)}
                className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition cursor-pointer group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-base font-semibold text-gray-900 group-hover:text-blue-600 transition">
                        {task.title}
                      </h3>
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                        status === 'graded'   ? 'bg-green-100 text-green-700' :
                        status === 'submitted' ? 'bg-blue-100 text-blue-700' :
                        status === 'overdue'  ? 'bg-red-100 text-red-700' :
                                                'bg-yellow-100 text-yellow-700'
                      }`}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </span>
                    </div>
                    <p className="text-gray-500 text-sm mb-3 line-clamp-2">{task.description}</p>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <FiCalendar size={13} /> Due: {formatDate(task.dueDate)}
                      </span>
                      <span className={`flex items-center gap-1 font-medium ${
                        days < 0 ? 'text-red-600' : days <= 2 ? 'text-orange-500' : 'text-gray-500'
                      }`}>
                        <FiClock size={13} />
                        {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `${days}d left`}
                      </span>
                    </div>
                  </div>
                  {task.mySubmission?.grade !== undefined ? (
                    <div className="ml-4 text-right">
                      <p className="text-2xl font-bold text-blue-600">{task.mySubmission.grade}%</p>
                      <p className="text-xs text-gray-400">Score</p>
                    </div>
                  ) : !task.mySubmission ? (
                    <div className="ml-4 bg-blue-50 p-2 rounded-lg">
                      <FiSend size={18} className="text-blue-600" />
                    </div>
                  ) : null}
                  <FiChevronRight size={18} className="ml-2 text-gray-400 group-hover:text-blue-600 transition" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────
const StudentDashboard = () => {
  const { user } = useAuth();
  const [cls, setCls] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [classRes, subjectsRes] = await Promise.all([
          api.get('/student/my-class'),
          api.get('/student/subjects'),
        ]);
        setCls(classRes.data);
        setSubjects(subjectsRes.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <Layout navItems={navItems} title="Dashboard">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
            <p className="mt-4 text-gray-500">Loading your dashboard…</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout navItems={navItems} title="Dashboard">
      <div className="space-y-6">
        {selectedSubject ? (
          <SubjectTasksView
            cls={cls}
            subject={selectedSubject}
            onBack={() => setSelectedSubject(null)}
          />
        ) : (
          <>
            {/* Header */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Welcome, {user?.name}!</h1>
              <p className="text-gray-500 mt-1">Select a subject to view tasks</p>
            </div>

            {/* Class Card */}
            {cls ? (
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl text-white p-6 shadow-lg">
                <p className="text-blue-100 text-sm mb-1">Your Class</p>
                <p className="text-3xl font-bold">{cls.name}</p>
                <p className="text-blue-100 text-sm mt-2">{subjects.length} subjects</p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-amber-800">
                <p className="font-semibold">No class assigned yet</p>
                <p className="text-sm mt-1">Please contact your administrator to be assigned to a class.</p>
              </div>
            )}

            {/* Subjects Grid */}
            {cls && (
              <>
                <h2 className="text-xl font-semibold text-gray-900">Subjects</h2>
                {subjects.length === 0 ? (
                  <div className="bg-white rounded-lg p-12 text-center border border-gray-200">
                    <FiBook size={48} className="mx-auto text-gray-300 mb-3" />
                    <p className="text-gray-500">No subjects found for your class</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {subjects.map(({ subject, teacher, taskCount }) => (
                      <SubjectCard
                        key={subject}
                        subject={subject}
                        teacher={teacher}
                        taskCount={taskCount}
                        onClick={() => setSelectedSubject(subject)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </Layout>
  );
};

export default StudentDashboard;
