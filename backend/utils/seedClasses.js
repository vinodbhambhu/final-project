const { Class, CLASS_SUBJECTS } = require('../models/Class');

const seedClasses = async () => {
  try {
    // Drop any old conflicting indexes that may exist from previous schema
    try {
      await Class.collection.dropIndex('name_1');
    } catch (_) { /* index may not exist, ignore */ }

    for (let num = 1; num <= 12; num++) {
      const exists = await Class.findOne({ classNumber: num });
      if (!exists) {
        await Class.create({
          classNumber: num,
          name: `Class ${num}`,
          subjects: CLASS_SUBJECTS[num],
          description: `Standard curriculum for Class ${num}`,
        });
        console.log(`✅ Seeded Class ${num}`);
      } else {
        // Update subjects if they changed
        if (!exists.subjects || exists.subjects.length === 0) {
          exists.subjects = CLASS_SUBJECTS[num];
          await exists.save();
          console.log(`🔄 Updated subjects for Class ${num}`);
        }
      }
    }
    console.log('✅ All 12 classes ready');
  } catch (err) {
    console.error('❌ Error seeding classes:', err.message);
  }
};

module.exports = seedClasses;
