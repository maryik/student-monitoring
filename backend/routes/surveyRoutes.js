const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const {
  getQuestions,
  startSurvey,
  saveAnswer,
  completeSurvey,
  getStudentSurveys,
  getLatestResults
} = require('../controllers/surveyController');

// Все маршруты требуют авторизации
router.use(authMiddleware);

// Получить все вопросы
router.get('/questions', getQuestions);

// Работа с опросом
router.post('/start', startSurvey);
router.post('/answer', saveAnswer);
router.post('/complete', completeSurvey);

// Получить историю и результаты
router.get('/student/:studentId', getStudentSurveys);
router.get('/results/:studentId', getLatestResults);

module.exports = router;