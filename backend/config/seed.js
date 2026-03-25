const User = require('../models/User');

const seedTeacher = async () => {
  try {
    const teacherExists = await User.findOne({ email: 'teacher@academy.com' });
    
    if (!teacherExists) {
      await User.create({
        fullName: 'Преподаватель',
        email: 'teacher@academy.com',
        password: 'teacher123',
        role: 'teacher',
        isActive: true
      });
      console.log('✅ Учётная запись преподавателя создана');
    } else {
      console.log('✅ Учётная запись преподавателя уже существует');
    }
  } catch (error) {
    console.error('❌ Ошибка при создании преподавателя:', error.message);
  }
};

module.exports = seedTeacher;