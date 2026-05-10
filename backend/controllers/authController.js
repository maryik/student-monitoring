const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Регистрация
exports.register = async (req, res) => {
  try {
    const { fullName, email, password, group, course } = req.body;
    
    // Проверяем обязательные поля
    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Все обязательные поля должны быть заполнены'
      });
    }
    
    // Проверяем существующего пользователя
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        message: 'Пользователь с таким email уже существует' 
      });
    }
    
    // Генерируем username из email
    let username = email.split('@')[0];
    let finalUsername = username;
    let counter = 1;
    while (await User.findOne({ username: finalUsername })) {
      finalUsername = `${username}${counter}`;
      counter++;
    }
    
    // Генерируем studentId
    let studentId = email.split('@')[0];
    let finalStudentId = studentId;
    counter = 1;
    while (await User.findOne({ studentId: finalStudentId })) {
      finalStudentId = `${studentId}${counter}`;
      counter++;
    }
    
    // Хешируем пароль ТОЛЬКО ЗДЕСЬ
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const user = new User({
      username: finalUsername,
      email,
      password: hashedPassword, // Сохраняем хеш
      fullName: fullName,
      studentName: fullName,
      studentId: finalStudentId,
      group: group || 'Не указана',
      course: course || 1,
      role: 'student'
    });
    
    await user.save();
    
    const token = jwt.sign(
      { 
        id: user._id, 
        username: user.username, 
        role: user.role,
        studentId: user.studentId
      },
      process.env.JWT_SECRET || 'your_secret_key',
      { expiresIn: '7d' }
    );
    
    res.status(201).json({
      success: true,
      message: 'Регистрация успешна',
      token,
      user: {
        id: user._id,
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        studentName: user.studentName,
        studentId: user.studentId,
        group: user.group,
        course: user.course,
        avatar: user.avatar,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка регистрации', 
      error: error.message 
    });
  }
};

// Логин
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    console.log('Login attempt:', { email });
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email и пароль обязательны'
      });
    }
    
    // Ищем пользователя
    const user = await User.findOne({ email });
    
    if (!user) {
      console.log('User not found:', email);
      return res.status(401).json({ 
        success: false,
        message: 'Неверный email или пароль' 
      });
    }
    
    // Сравниваем пароль
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    console.log('Password valid:', isValidPassword);
    
    if (!isValidPassword) {
      console.log('Invalid password for user:', email);
      return res.status(401).json({ 
        success: false,
        message: 'Неверный email или пароль' 
      });
    }
    
    const token = jwt.sign(
      { 
        id: user._id, 
        username: user.username, 
        role: user.role,
        studentId: user.studentId
      },
      process.env.JWT_SECRET || 'your_secret_key',
      { expiresIn: '7d' }
    );
    
    console.log('Login successful:', email);
    
    res.json({
      success: true,
      message: 'Вход выполнен успешно',
      token,
      user: {
        id: user._id,
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        studentName: user.studentName,
        studentId: user.studentId,
        group: user.group,
        course: user.course,
        avatar: user.avatar,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка входа', 
      error: error.message 
    });
  }
};

// Получить профиль
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }
    
    res.json({
      success: true,
      user: {
        id: user._id,
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        studentName: user.studentName,
        studentId: user.studentId,
        group: user.group,
        course: user.course,
        avatar: user.avatar,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Ошибка получения данных пользователя' 
    });
  }
};