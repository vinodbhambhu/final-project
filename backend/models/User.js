const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role:     { type: String, enum: ['admin', 'teacher', 'student'], required: true },
    status:   { type: String, enum: ['pending', 'approved', 'rejected', 'inactive'], default: 'pending' },
    // Student-specific: which class they belong to
    class:    { type: mongoose.Schema.Types.ObjectId, ref: 'Class', default: null },
    // Teacher-specific: primary subject label (kept for display)
    subject:  { type: String, trim: true, default: '' },
    // Teacher-specific: all subjects this teacher teaches (stored as array)
    subjects: [{ type: String, trim: true }],
    // Teacher-specific: classes assigned to teach
    classes:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Class' }],
  },
  { timestamps: true }
);

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
