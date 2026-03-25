const User = require('../models/User');

// Получить всех студентов
exports.getAllStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' })
      .select('-password')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: students.length,
      students
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка получения студентов', error: error.message });
  }
};

// Получить студента по ID
exports.getStudentById = async (req, res) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' }).select('-password');
    
    if (!student) {
      return res.status(404).json({ message: 'Студент не найден' });
    }
    
    res.json({ student });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка получения студента', error: error.message });
  }
};

// Обновить студента
exports.updateStudent = async (req, res) => {
  try {
    const { fullName, group, isActive } = req.body;
    
    const student = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'student' },
      { fullName, group, isActive },
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!student) {
      return res.status(404).json({ message: 'Студент не найден' });
    }
    
    res.json({
      message: 'Студент обновлён',
      student
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка обновления студента', error: error.message });
  }
};

// Удалить студента (деактивировать)
exports.deleteStudent = async (req, res) => {
  try {
    const student = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'student' },
      { isActive: false },
      { new: true }
    ).select('-password');
    
    if (!student) {
      return res.status(404).json({ message: 'Студент не найден' });
    }
    
    res.json({
      message: 'Студент деактивирован',
      student
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка удаления студента', error: error.message });
  }
};

// Получить уникальные группы
exports.getGroups = async (req, res) => {
  try {
    const groups = await User.distinct('group', { role: 'student', group: { $ne: null } });
    res.json({ groups });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка получения групп', error: error.message });
  }
};