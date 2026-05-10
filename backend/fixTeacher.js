// backend/fixTeacher.js - СКОПИРУЙТЕ И ЗАПУСТИТЕ
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGODB_URI = 'mongodb://admin:securepassword123@localhost:27017/student-monitoring?authSource=admin';

async function fix() {
  try {
    await mongoose.connect(MONGODB_URI);
    const db = mongoose.connection.db;
    const collection = db.collection('users');
    
    // Удаляем старого
    await collection.deleteMany({ email: 'teacher@academy.com' });
    console.log('🗑️ Старый преподаватель удален');
    
    // Хешируем пароль
    const hash = await bcrypt.hash('teacher123', 10);
    console.log('🔐 Хеш:', hash);
    
    // Вставляем с хешем
    await collection.insertOne({
      username: 'teacher',
      email: 'teacher@academy.com',
      password: hash,
      fullName: 'Преподаватель',
      studentName: 'Преподаватель',
      role: 'teacher',
      group: 'Администрация',
      course: 1,
      avatar: null,
      createdAt: new Date()
    });
    
    console.log('✅ Преподаватель создан с хешем!');
    console.log('📧 teacher@academy.com');
    console.log('🔑 teacher123');
    
    // Проверка
    const user = await collection.findOne({ email: 'teacher@academy.com' });
    const isValid = await bcrypt.compare('teacher123', user.password);
    console.log(`🔍 Проверка входа: ${isValid ? '✅ РАБОТАЕТ' : '❌ НЕ РАБОТАЕТ'}`);
    
    process.exit(0);
  } catch (err) {
    console.error('Ошибка:', err);
    process.exit(1);
  }
}

fix();