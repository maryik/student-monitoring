const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your_secret_key', {
    expiresIn: '7d'
  });
};

// Регистрация - ВСЕГДА создаёт студента
exports.register = async (req, res) => {
  try {
    const { fullName, email, password, group } = req.body;

    // Проверка существующего пользователя
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Пользователь с таким email уже существует' });
    }

    // Проверка, что email не совпадает с учительским
    if (email === 'teacher@academy.com') {
      return res.status(400).json({ message: 'Этот email зарезервирован' });
    }

    // Создаём пользователя как студента
    const user = await User.create({
      fullName,
      email,
      password,
      role: 'student',  // Всегда студент!
      group: group || null,
      isActive: true
    });

    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Регистрация успешна',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        group: user.group
      },
      token
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка при регистрации', error: error.message });
  }
};

// Вход
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(401).json({ message: 'Неверный email или пароль' });
    }

    const isPasswordValid = await user.comparePassword(password);
    
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Неверный email или пароль' });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id);

    res.json({
      message: 'Вход выполнен успешно',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        group: user.group
      },
      token
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка при входе', error: error.message });
  }
};

// Получение текущего пользователя
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка получения данных', error: error.message });
  }
};