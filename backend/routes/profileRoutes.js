const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  getProfile,
  updateProfile,
  requestEmailChange,
  confirmEmailChange,
  requestPasswordChange,
  confirmPasswordChange,
  uploadAvatar,
  deleteAvatar
} = require('../controllers/profileController');

// Все маршруты требуют авторизации
router.use(authMiddleware);

// Получение и обновление профиля
router.get('/me', getProfile);
router.put('/profile', updateProfile);  // ← здесь был undefined

// Управление аватаркой
router.post('/avatar', upload.single('avatar'), uploadAvatar);
router.delete('/avatar', deleteAvatar);

// Смена email
router.post('/email/request', requestEmailChange);
router.post('/email/confirm', confirmEmailChange);

// Смена пароля
router.post('/password/request', requestPasswordChange);
router.post('/password/confirm', confirmPasswordChange);

module.exports = router;