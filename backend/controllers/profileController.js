const User = require('../models/User');
const bcrypt = require('bcryptjs');
const { sendVerificationCode } = require('../config/email'); // 👈 ДОБАВЬ ЭТУ СТРОКУ

// Генерация 6-значного кода
const generateCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// ✅ Обновление профиля (имя, группа)
exports.updateProfile = async (req, res) => {
  try {
    const { fullName, group } = req.body;
    const userId = req.user.id;

    const updates = {};
    if (fullName !== undefined) updates.fullName = fullName;
    if (group !== undefined) updates.group = group;

    const user = await User.findByIdAndUpdate(
      userId,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      message: 'Профиль обновлён',
      user
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка обновления профиля', error: error.message });
  }
};

// ✅ Запрос на смену email
exports.requestEmailChange = async (req, res) => {
  try {
    const { newEmail, password } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId).select('+password');
    
    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Неверный пароль' });
    }

    const existingUser = await User.findOne({ email: newEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'Этот email уже используется' });
    }

    const code = generateCode();
    
    user.emailChangeRequest = {
      newEmail,
      code,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000)
    };
    await user.save();

    // 👇 ДОБАВЛЯЕМ ОТПРАВКУ ПИСЬМА
    try {
      await sendVerificationCode(newEmail, code, 'email');
      res.json({
        message: 'Код подтверждения отправлен на новый email',
        ...(process.env.NODE_ENV === 'development' && { debugCode: code })
      });
    } catch (emailError) {
      console.error('❌ Ошибка отправки email:', emailError.message);
      res.status(500).json({ message: 'Не удалось отправить код на email' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Ошибка запроса смены email', error: error.message });
  }
};

// ✅ Подтверждение смены email
exports.confirmEmailChange = async (req, res) => {
  try {
    const { code } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    
    if (!user.emailChangeRequest) {
      return res.status(400).json({ message: 'Нет активного запроса на смену email' });
    }

    if (user.emailChangeRequest.code !== code) {
      return res.status(400).json({ message: 'Неверный код подтверждения' });
    }

    if (user.emailChangeRequest.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Код подтверждения истёк' });
    }

    user.email = user.emailChangeRequest.newEmail;
    user.emailChangeRequest = undefined;
    await user.save();

    res.json({
      message: 'Email успешно изменён',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка подтверждения email', error: error.message });
  }
};

// ✅ Запрос на смену пароля
exports.requestPasswordChange = async (req, res) => {
  try {
    const { currentPassword } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId).select('+password');
    
    const isValidPassword = await user.comparePassword(currentPassword);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Неверный текущий пароль' });
    }

    const code = generateCode();
    
    user.passwordResetRequest = {
      code,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000)
    };
    await user.save();

    // 👇 ДОБАВЛЯЕМ ОТПРАВКУ ПИСЬМА НА ТЕКУЩИЙ EMAIL ПОЛЬЗОВАТЕЛЯ
    try {
      await sendVerificationCode(user.email, code, 'password');
      res.json({
        message: 'Код подтверждения отправлен на вашу почту',
        ...(process.env.NODE_ENV === 'development' && { debugCode: code })
      });
    } catch (emailError) {
      console.error('❌ Ошибка отправки email:', emailError.message);
      res.status(500).json({ message: 'Не удалось отправить код на email' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Ошибка запроса смены пароля', error: error.message });
  }
};

// ✅ Подтверждение смены пароля
exports.confirmPasswordChange = async (req, res) => {
  try {
    const { code, newPassword } = req.body;
    const userId = req.user.id;

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Пароль должен быть минимум 6 символов' });
    }

    const user = await User.findById(userId).select('+password');
    
    if (!user.passwordResetRequest) {
      return res.status(400).json({ message: 'Нет активного запроса на смену пароля' });
    }

    if (user.passwordResetRequest.code !== code) {
      return res.status(400).json({ message: 'Неверный код подтверждения' });
    }

    if (user.passwordResetRequest.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Код подтверждения истёк' });
    }

    user.password = newPassword;
    user.passwordResetRequest = undefined;
    await user.save();

    res.json({ message: 'Пароль успешно изменён' });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка смены пароля', error: error.message });
  }
};

// ✅ Загрузка аватарки
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Файл не загружен' });
    }

    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatar: avatarUrl },
      { new: true }
    ).select('-password');

    res.json({
      message: 'Аватарка загружена',
      avatar: avatarUrl,
      user
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка загрузки аватарки', error: error.message });
  }
};

// ✅ Удаление аватарки
exports.deleteAvatar = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatar: null },
      { new: true }
    ).select('-password');

    res.json({
      message: 'Аватарка удалена',
      user
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка удаления аватарки', error: error.message });
  }
};

// ✅ Получение профиля
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка получения профиля', error: error.message });
  }
};