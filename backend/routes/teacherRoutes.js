const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { getStats, getMyProfile, getClasses, getMySubjects } = require('../controllers/teacherController');

router.use(protect, authorize('teacher'));

router.get('/stats',    getStats);
router.get('/me',       getMyProfile);
router.get('/classes',  getClasses);
router.get('/subjects', getMySubjects);

module.exports = router;
