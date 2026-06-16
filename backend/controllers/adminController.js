const User = require('../models/User');
const { Class } = require('../models/Class');
const ActivityLog = require('../models/ActivityLog');

// GET /api/admin/stats
const getStats = async (req, res) => {
  const [teachers, students, pendingTeachers] = await Promise.all([
    User.countDocuments({ role: 'teacher', status: 'approved' }),
    User.countDocuments({ role: 'student', status: 'approved' }),
    User.countDocuments({ role: 'teacher', status: 'pending' }),
  ]);
  const Task = require('../models/Task');
  const activeTasks = await Task.countDocuments({ isActive: true });
  res.json({ teachers, students, pendingTeachers, activeTasks });
};

// GET /api/admin/pending-teachers
const getPendingTeachers = async (req, res) => {
  const teachers = await User.find({ role: 'teacher', status: 'pending' }).sort({ createdAt: -1 });
  res.json(teachers);
};

// PATCH /api/admin/users/:id/status
const updateUserStatus = async (req, res) => {
  const { status } = req.body;
  const allowed = ['approved', 'rejected', 'inactive', 'pending'];
  if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status' });

  const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!user) return res.status(404).json({ message: 'User not found' });

  await ActivityLog.create({
    actor: req.user._id, actorName: req.user.name,
    action: `${user.role} ${status}`,
    category: 'user',
    details: `${user.name} (${user.email}) status set to ${status}`,
  });

  res.json(user);
};

// GET /api/admin/users
const getAllUsers = async (req, res) => {
  const { role, status, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (search) filter.$or = [
    { name: { $regex: search, $options: 'i' } },
    { email: { $regex: search, $options: 'i' } },
  ];
  const users = await User.find(filter).populate('class', 'name').sort({ createdAt: -1 });
  res.json(users);
};

// DELETE /api/admin/users/:id
const deleteUser = async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ message: 'User deleted' });
};

// ─── Classes ────────────────────────────────────────────────────

// POST /api/admin/classes  (kept for manual creation if needed)
const createClass = async (req, res) => {
  const { name, description, classNumber } = req.body;
  if (!name) return res.status(400).json({ message: 'Class name required' });

  const { CLASS_SUBJECTS } = require('../models/Class');
  const subjects = classNumber ? (CLASS_SUBJECTS[classNumber] || []) : [];

  const cls = await Class.create({ name, description, classNumber, subjects, createdBy: req.user._id });

  await ActivityLog.create({
    actor: req.user._id, actorName: req.user.name,
    action: 'Class created', category: 'class', details: name,
  });

  res.status(201).json(cls);
};

// GET /api/admin/classes
const getClasses = async (req, res) => {
  const classes = await Class.find()
    .sort({ classNumber: 1 })
    .populate('teacherAssignments.teacher', 'name email subject');

  const withCounts = await Promise.all(classes.map(async (c) => {
    const studentCount = await User.countDocuments({ class: c._id, role: 'student', status: 'approved' });
    return { ...c.toObject(), studentCount };
  }));
  res.json(withCounts);
};

// PATCH /api/admin/users/:id/assign-class
const assignClassToStudent = async (req, res) => {
  const { classId } = req.body;
  if (!classId) return res.status(400).json({ message: 'classId required' });

  const cls = await Class.findById(classId);
  if (!cls) return res.status(404).json({ message: 'Class not found' });

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { class: classId },
    { new: true }
  ).populate('class', 'name');

  if (!user) return res.status(404).json({ message: 'User not found' });

  await ActivityLog.create({
    actor: req.user._id, actorName: req.user.name,
    action: 'Student assigned to class',
    category: 'user',
    details: `${user.name} assigned to ${cls.name}`,
  });

  res.json(user);
};

// GET /api/admin/logs
const getActivityLogs = async (req, res) => {
  const logs = await ActivityLog.find()
    .sort({ createdAt: -1 })
    .limit(50);
  res.json(logs);
};

// ─── Teachers ──────────────────────────────────────────────────

// PATCH /api/admin/teachers/:id/subject
const assignTeacherSubject = async (req, res) => {
  const { subject } = req.body;
  if (!subject) return res.status(400).json({ message: 'Subject required' });

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { subject },
    { new: true }
  ).populate('classes', 'name subject');

  if (!user) return res.status(404).json({ message: 'Teacher not found' });
  if (user.role !== 'teacher') return res.status(400).json({ message: 'User is not a teacher' });

  await ActivityLog.create({
    actor: req.user._id, actorName: req.user.name,
    action: 'Teacher subject assigned',
    category: 'user',
    details: `${user.name} assigned to teach ${subject}`,
  });

  res.json(user);
};

// PATCH /api/admin/teachers/:id/classes
const assignTeacherClasses = async (req, res) => {
  const { classIds } = req.body;
  if (!Array.isArray(classIds)) return res.status(400).json({ message: 'classIds must be an array' });

  const classes = await Class.find({ _id: { $in: classIds } });
  if (classes.length !== classIds.length) {
    return res.status(404).json({ message: 'One or more classes not found' });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { classes: classIds },
    { new: true }
  ).populate('classes', 'name');

  if (!user) return res.status(404).json({ message: 'Teacher not found' });
  if (user.role !== 'teacher') return res.status(400).json({ message: 'User is not a teacher' });

  await ActivityLog.create({
    actor: req.user._id, actorName: req.user.name,
    action: 'Teacher classes assigned',
    category: 'user',
    details: `${user.name} assigned to ${classIds.length} class(es)`,
  });

  res.json(user);
};

// GET /api/admin/teachers/:id
const getTeacher = async (req, res) => {
  const user = await User.findById(req.params.id)
    .populate('classes', 'name');
  if (!user) return res.status(404).json({ message: 'Teacher not found' });
  if (user.role !== 'teacher') return res.status(400).json({ message: 'User is not a teacher' });
  res.json(user);
};

// GET /api/admin/teachers  — list all approved teachers
const getAllTeachers = async (req, res) => {
  const teachers = await User.find({ role: 'teacher', status: 'approved' })
    .select('name email subject classes')
    .populate('classes', 'name classNumber')
    .sort({ name: 1 });
  res.json(teachers);
};

// ─── NEW: Assign teacher to a class+subject ──────────────────────────────────
// POST /api/admin/classes/:classId/assign-teacher
// Body: { teacherId, subject }
const assignTeacherToClassSubject = async (req, res) => {
  const { teacherId, subject } = req.body;
  if (!teacherId || !subject) {
    return res.status(400).json({ message: 'teacherId and subject are required' });
  }

  const cls = await Class.findById(req.params.classId);
  if (!cls) return res.status(404).json({ message: 'Class not found' });

  const teacher = await User.findById(teacherId);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(404).json({ message: 'Teacher not found' });
  }

  // Check if the subject belongs to this class
  if (!cls.subjects.includes(subject)) {
    return res.status(400).json({ message: `"${subject}" is not a valid subject for ${cls.name}` });
  }

  // Replace existing assignment for this subject (or add new one)
  const existingIdx = cls.teacherAssignments.findIndex(a => a.subject === subject);
  if (existingIdx >= 0) {
    cls.teacherAssignments[existingIdx].teacher = teacherId;
  } else {
    cls.teacherAssignments.push({ teacher: teacherId, subject });
  }

  // Add this class to the teacher's classes array (if not already there)
  if (!teacher.classes.map(String).includes(String(cls._id))) {
    teacher.classes.push(cls._id);
  }

  // Store subject in teacher's subjects array (if not already there)
  if (!teacher.subjects) teacher.subjects = [];
  if (!teacher.subjects.includes(subject)) {
    teacher.subjects.push(subject);
  }
  // Also update the primary subject field if empty
  if (!teacher.subject) teacher.subject = subject;

  await teacher.save();

  await cls.save();

  const populated = await Class.findById(cls._id)
    .populate('teacherAssignments.teacher', 'name email');

  await ActivityLog.create({
    actor: req.user._id, actorName: req.user.name,
    action: 'Teacher assigned to class subject',
    category: 'class',
    details: `${teacher.name} assigned to teach ${subject} in ${cls.name}`,
  });

  res.json(populated);
};

// DELETE /api/admin/classes/:classId/assign-teacher
// Body: { subject }  — removes a teacher assignment for a subject
const removeTeacherFromClassSubject = async (req, res) => {
  const { subject } = req.body;
  if (!subject) return res.status(400).json({ message: 'subject is required' });

  const cls = await Class.findById(req.params.classId);
  if (!cls) return res.status(404).json({ message: 'Class not found' });

  cls.teacherAssignments = cls.teacherAssignments.filter(a => a.subject !== subject);
  await cls.save();

  res.json({ message: `Teacher removed from ${subject} in ${cls.name}` });
};

module.exports = {
  getStats, getPendingTeachers, updateUserStatus, getAllUsers, deleteUser,
  createClass, getClasses, assignClassToStudent, getActivityLogs,
  assignTeacherSubject, assignTeacherClasses, getTeacher, getAllTeachers,
  assignTeacherToClassSubject, removeTeacherFromClassSubject,
};
