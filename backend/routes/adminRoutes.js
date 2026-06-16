const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getStats, getPendingTeachers, updateUserStatus, getAllUsers, deleteUser,
  createClass, getClasses, assignClassToStudent, getActivityLogs,
  assignTeacherSubject, assignTeacherClasses, getTeacher, getAllTeachers,
  assignTeacherToClassSubject, removeTeacherFromClassSubject,
} = require('../controllers/adminController');

router.use(protect, authorize('admin'));

router.get('/stats',              getStats);
router.get('/pending-teachers',   getPendingTeachers);
router.get('/users',              getAllUsers);
router.delete('/users/:id',       deleteUser);
router.patch('/users/:id/status', updateUserStatus);
router.patch('/users/:id/assign-class', assignClassToStudent);
router.get('/classes',            getClasses);
router.post('/classes',           createClass);
router.get('/logs',               getActivityLogs);

// Teacher management
router.get('/teachers',               getAllTeachers);
router.get('/teachers/:id',           getTeacher);
router.patch('/teachers/:id/subject', assignTeacherSubject);
router.patch('/teachers/:id/classes', assignTeacherClasses);

// Class subject–teacher assignment
router.post('/classes/:classId/assign-teacher',   assignTeacherToClassSubject);
router.delete('/classes/:classId/assign-teacher', removeTeacherFromClassSubject);

module.exports = router;
