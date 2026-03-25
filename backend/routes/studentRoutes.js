const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const {
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  getGroups
} = require('../controllers/studentController');

// Все маршруты требуют авторизации
router.use(authMiddleware);

// Получить всех студентов и группы
router.get('/', getAllStudents);
router.get('/groups', getGroups);

// Получить, обновить, удалить студента
router.get('/:id', getStudentById);
router.put('/:id', updateStudent);
router.delete('/:id', deleteStudent);

module.exports = router;