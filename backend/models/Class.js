const mongoose = require('mongoose');

// Predefined subjects per class (1–12)
const CLASS_SUBJECTS = {
  1:  ['English', 'Mathematics', 'EVS', 'Hindi', 'Art & Craft', 'Physical Education'],
  2:  ['English', 'Mathematics', 'EVS', 'Hindi', 'Art & Craft', 'Physical Education'],
  3:  ['English', 'Mathematics', 'EVS', 'Hindi', 'Computer Science', 'Art & Craft', 'Physical Education'],
  4:  ['English', 'Mathematics', 'EVS', 'Hindi', 'Computer Science', 'Art & Craft', 'Physical Education'],
  5:  ['English', 'Mathematics', 'Science', 'Social Studies', 'Hindi', 'Computer Science', 'Physical Education'],
  6:  ['English', 'Mathematics', 'Science', 'Social Studies', 'Hindi', 'Computer Science', 'Physical Education'],
  7:  ['English', 'Mathematics', 'Science', 'Social Studies', 'Hindi', 'Computer Science', 'Physical Education'],
  8:  ['English', 'Mathematics', 'Science', 'Social Studies', 'Hindi', 'Computer Science', 'Physical Education'],
  9:  ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Social Science', 'Hindi', 'Computer Science'],
  10: ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Social Science', 'Hindi', 'Computer Science'],
  11: ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Physical Education', 'Economics', 'Accountancy', 'Business Studies', 'History', 'Geography'],
  12: ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Physical Education', 'Economics', 'Accountancy', 'Business Studies', 'History', 'Geography'],
};

// Teacher assignment: which teacher teaches which subject in which class
const teacherSubjectSchema = new mongoose.Schema({
  teacher:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject:  { type: String, required: true, trim: true },
}, { _id: false });

const classSchema = new mongoose.Schema(
  {
    // classNumber: 1–12
    classNumber:      { type: Number, required: true, unique: true, min: 1, max: 12 },
    name:             { type: String, required: true, unique: true, trim: true }, // e.g. "Class 1"
    description:      { type: String, default: '' },
    // List of subjects available for this class (seeded from CLASS_SUBJECTS)
    subjects:         [{ type: String, trim: true }],
    // Teacher assignments: one teacher per subject per class
    teacherAssignments: [teacherSubjectSchema],
    createdBy:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

const Class = mongoose.model('Class', classSchema);

module.exports = { Class, CLASS_SUBJECTS };
