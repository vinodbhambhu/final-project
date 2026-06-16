const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { Class } = require('../models/Class');
const Task = require('../models/Task');

router.use(protect, authorize('student'));

// GET /api/student/my-class
// Returns the student's class with full subjects + teacher assignments
router.get('/my-class', async (req, res) => {
  if (!req.user.class) return res.json(null);
  const cls = await Class.findById(req.user.class)
    .populate('teacherAssignments.teacher', 'name email');
  res.json(cls);
});

// GET /api/student/subjects
// Returns subjects for the student's class, each with assigned teacher info
router.get('/subjects', async (req, res) => {
  if (!req.user.class) return res.json([]);

  const cls = await Class.findById(req.user.class)
    .populate('teacherAssignments.teacher', 'name email');

  if (!cls) return res.json([]);

  // Build a map: subject -> teacher info
  const teacherMap = {};
  (cls.teacherAssignments || []).forEach(a => {
    if (a.teacher) {
      teacherMap[a.subject] = a.teacher;
    }
  });

  // For each subject, count pending tasks
  const subjectData = await Promise.all(
    cls.subjects.map(async (subject) => {
      const taskCount = await Task.countDocuments({
        classes: cls._id,
        subject,
        isActive: true,
      });
      return {
        subject,
        teacher: teacherMap[subject] || null,
        taskCount,
      };
    })
  );

  res.json(subjectData);
});

// GET /api/student/subjects/:subject/tasks
// Returns all tasks for the student's class filtered by subject
router.get('/subjects/:subject/tasks', async (req, res) => {
  if (!req.user.class) return res.json([]);

  const subject = decodeURIComponent(req.params.subject);

  const tasks = await Task.find({
    classes: req.user.class,
    subject,
    isActive: true,
  })
    .populate('teacher', 'name email')
    .sort({ dueDate: 1 });

  const Submission = require('../models/Submission');
  const enriched = await Promise.all(tasks.map(async (t) => {
    const submission = await Submission.findOne({ task: t._id, student: req.user._id });
    return {
      ...t.toObject(),
      mySubmission: submission || null,
      isLate: new Date() > new Date(t.dueDate),
    };
  }));

  res.json(enriched);
});

module.exports = router;
