const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { getDashboardStats, getSurveyTrend } = require('../controllers/dashboardController');

router.use(authMiddleware);

router.get('/stats', getDashboardStats);
router.get('/trend', getSurveyTrend);

module.exports = router;