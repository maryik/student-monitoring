require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Подключение маршрутов
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const studentRoutes = require('./routes/studentRoutes');
const surveyRoutes = require('./routes/surveyRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/survey', surveyRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Маршрут не найден' });
});

app.use((err, req, res, next) => {
  console.error('❌ Ошибка:', err.stack);
  res.status(500).json({ message: 'Внутренняя ошибка сервера', error: err.message });
});

// Функция для создания пользователей по умолчанию
const createDefaultUsers = async () => {
  try {
    console.log('\n🔄 Проверка и создание пользователей по умолчанию...');
    
    // Создаем преподавателя если его нет
    let teacher = await User.findOne({ email: 'teacher@academy.com' });
    if (!teacher) {
      console.log('📝 Создаем преподавателя с паролем "teacher123" (будет захэширован автоматически)');
      teacher = new User({
        username: 'teacher',
        email: 'teacher@academy.com',
        password: 'teacher123', // Передаем ОБЫЧНЫЙ пароль, модель сама захеширует
        fullName: 'Преподаватель',
        studentName: 'Преподаватель',
        role: 'teacher',
        group: 'Администрация',
        course: 1
      });
      await teacher.save();
      console.log('✅ Преподаватель создан: teacher@academy.com / teacher123');
    } else {
      console.log('✅ Преподаватель уже существует');
    }
    
    // Проверяем, что пароль захэширован
    const checkTeacher = await User.findOne({ email: 'teacher@academy.com' });
    console.log(`\n🔍 Проверка преподавателя:`);
    console.log(`   Пароль в БД: ${checkTeacher.password.substring(0, 30)}...`);
    console.log(`   Начинается с $2a$: ${checkTeacher.password.startsWith('$2a$') ? '✅ ДА' : '❌ НЕТ'}`);
    
    const isValid = await bcrypt.compare('teacher123', checkTeacher.password);
    console.log(`   Вход с teacher123: ${isValid ? '✅ УСПЕШНО' : '❌ НЕ УСПЕШНО'}`);
    
  } catch (error) {
    console.error('❌ Ошибка создания пользователей по умолчанию:', error.message);
    console.error(error.stack);
  }
};

// Подключение к MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://admin:securepassword123@localhost:27017/student-monitoring?authSource=admin';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('✅ Connected to MongoDB');
    await createDefaultUsers();
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });

const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅ Server running on port ${PORT}`);
  console.log(`📍 API: http://localhost:${PORT}/api`);
  console.log(`🏥 Health: http://localhost:${PORT}/api/health`);
});