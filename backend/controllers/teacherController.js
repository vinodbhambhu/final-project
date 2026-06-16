const { Class } = require('../models/Class');
const Task = require('../models/Task');
const Submission = require('../models/Submission');
const User = require('../models/User');

// GET /api/teacher/stats
const getStats = async (req, res) => {
  const [taskCount, totalStudents] = await Promise.all([
    Task.countDocuments({ teacher: req.user._id, isActive: true }),
    User.countDocuments({ role: 'student', status: 'approved' }),
  ]);

  const myTasks = await Task.find({ teacher: req.user._id }).select('_id');
  const submissionCount = await Submission.countDocuments({
    task: { $in: myTasks.map((t) => t._id) },
  });

  res.json({
    activeTasks:      taskCount,
    totalStudents,
    totalSubmissions: submissionCount,
  });
};

// GET /api/teacher/me
// Returns the logged-in teacher's full profile including assigned classes & subjects
const getMyProfile = async (req, res) => {
  const teacher = await User.findById(req.user._id)
    .populate('classes', 'name classNumber subjects teacherAssignments');

  if (!teacher) return res.status(404).json({ message: 'Teacher not found' });

  // Build list of subjects this teacher teaches per class (from Class.teacherAssignments)
  const classSubjects = [];
  for (const cls of (teacher.classes || [])) {
    const mySubjectsInClass = (cls.teacherAssignments || [])
      .filter(a => String(a.teacher) === String(req.user._id))
      .map(a => a.subject);
    if (mySubjectsInClass.length > 0) {
      classSubjects.push({ class: { _id: cls._id, name: cls.name, classNumber: cls.classNumber }, subjects: mySubjectsInClass });
    }
  }

  res.json({ ...teacher.toObject(), classSubjects });
};

// GET /api/teacher/classes
// Returns all classes (for task creation dropdowns) — teachers need this without admin access
const getClasses = async (req, res) => {
  const teacher = await User.findById(req.user._id).select('classes');

  let classes;
  if (teacher.classes && teacher.classes.length > 0) {
    // Return only the classes assigned to this teacher
    classes = await Class.find({ _id: { $in: teacher.classes } })
      .sort({ classNumber: 1 })
      .select('name classNumber subjects studentCount');
  } else {
    // Fallback: return all classes (teacher not yet assigned)
    classes = await Class.find().sort({ classNumber: 1 }).select('name classNumber subjects');
  }

  // Attach student counts
  const withCounts = await Promise.all(classes.map(async (c) => {
    const studentCount = await User.countDocuments({ class: c._id, role: 'student', status: 'approved' });
    return { ...c.toObject(), studentCount };
  }));

  res.json(withCounts);
};

// GET /api/teacher/subjects
// Returns the list of subjects this teacher is assigned to teach (stored in DB)
const getMySubjects = async (req, res) => {
  const teacher = await User.findById(req.user._id)
    .populate('classes', 'name classNumber teacherAssignments');

  // Collect unique subjects from Class.teacherAssignments
  const subjectSet = new Set();
  const detail = [];

  for (const cls of (teacher.classes || [])) {
    for (const a of (cls.teacherAssignments || [])) {
      if (String(a.teacher) === String(req.user._id)) {
        subjectSet.add(a.subject);
        detail.push({ subject: a.subject, class: cls.name, classNumber: cls.classNumber, classId: cls._id });
      }
    }
  }

  // Also include legacy subject field + subjects array stored on User
  (teacher.subjects || []).forEach(s => subjectSet.add(s));
  if (teacher.subject) subjectSet.add(teacher.subject);

  res.json({
    subjects: Array.from(subjectSet),  // unique subjects list for quick display
    detail,                             // per-class breakdown
  });
};

module.exports = { getStats, getMyProfile, getClasses, getMySubjects };
