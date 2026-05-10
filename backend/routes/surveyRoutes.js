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

// Используем middleware (теперь он не блокирует)
router.use(authMiddleware);

// Все маршруты работают
router.get('/questions', getQuestions);
router.post('/start', startSurvey);
router.post('/answer', saveAnswer);
router.post('/complete', completeSurvey);
router.get('/student/:studentId', getStudentSurveys);
router.get('/results/:studentId', getLatestResults);

module.exports = router;