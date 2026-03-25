import React, { useState, useRef, useEffect } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  User, 
  Mail, 
  Shield, 
  Edit2, 
  Save, 
  X,
  Calendar,
  Camera,
  Trash2,
  Key
} from 'lucide-react';

function Profile() {
  const { user, login } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    group: user?.group || ''
  });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const fileInputRef = useRef(null);

  // Состояния для смены email
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [emailStep, setEmailStep] = useState('request');
  const [emailPassword, setEmailPassword] = useState('');

  // Состояния для смены пароля
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordCode, setPasswordCode] = useState('');
  const [passwordStep, setPasswordStep] = useState('request');

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Формируем правильный URL для аватарки при загрузке пользователя
  useEffect(() => {
    if (user?.avatar) {
      setAvatarPreview(`http://localhost:5000${user.avatar}`);
    } else {
      setAvatarPreview(null);
    }
  }, [user]);

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  // Обновление профиля
  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await api.put('/api/profile/profile', formData);
      login(response.data.user);
      showMessage('success', 'Профиль обновлён');
      setIsEditing(false);
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Ошибка обновления');
    } finally {
      setLoading(false);
    }
  };

  // Загрузка аватарки
  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    setLoading(true);
    try {
      const response = await api.post('/api/profile/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setAvatarPreview(`http://localhost:5000${response.data.avatar}`);
      login(response.data.user);
      showMessage('success', 'Аватарка загружена');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  // Удаление аватарки
  const handleAvatarDelete = async () => {
    setLoading(true);
    try {
      const response = await api.delete('/api/profile/avatar');
      setAvatarPreview(null);
      login(response.data.user);
      showMessage('success', 'Аватарка удалена');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Ошибка удаления');
    } finally {
      setLoading(false);
    }
  };

  // Запрос на смену email
  const handleEmailRequest = async () => {
    setLoading(true);
    try {
      await api.post('/api/profile/email/request', {
        newEmail,
        password: emailPassword
      });
      setEmailStep('confirm');
      showMessage('success', 'Код подтверждения отправлен на новый email');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Ошибка запроса');
    } finally {
      setLoading(false);
    }
  };

  // Подтверждение смены email
  const handleEmailConfirm = async () => {
    setLoading(true);
    try {
      const response = await api.post('/api/profile/email/confirm', { code: emailCode });
      login(response.data.user);
      showMessage('success', 'Email успешно изменён');
      setShowEmailModal(false);
      setEmailStep('request');
      setNewEmail('');
      setEmailCode('');
      setEmailPassword('');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Ошибка подтверждения');
    } finally {
      setLoading(false);
    }
  };

  // Запрос на смену пароля
  const handlePasswordRequest = async () => {
    setLoading(true);
    try {
      await api.post('/api/profile/password/request', { currentPassword });
      setPasswordStep('confirm');
      showMessage('success', 'Код подтверждения отправлен на вашу почту');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Ошибка запроса');
    } finally {
      setLoading(false);
    }
  };

  // Подтверждение смены пароля
  const handlePasswordConfirm = async () => {
    if (newPassword.length < 6) {
      showMessage('error', 'Пароль должен быть минимум 6 символов');
      return;
    }
    setLoading(true);
    try {
      await api.post('/api/profile/password/confirm', {
        code: passwordCode,
        newPassword
      });
      showMessage('success', 'Пароль успешно изменён');
      setShowPasswordModal(false);
      setPasswordStep('request');
      setCurrentPassword('');
      setNewPassword('');
      setPasswordCode('');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Ошибка смены пароля');
    } finally {
      setLoading(false);
    }
  };

  const getRoleText = () => {
    switch(user?.role) {
      case 'admin': return 'Администратор системы';
      case 'teacher': return 'Преподаватель';
      default: return 'Студент';
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Сообщения */}
        {message.text && (
          <div className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-lg ${
            message.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
          }`}>
            {message.text}
          </div>
        )}

        {/* Header с аватаркой */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-8 text-white">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="w-24 h-24 bg-white/20 rounded-2xl flex items-center justify-center overflow-hidden">
                {avatarPreview ? (
                  <img 
                    src={avatarPreview} 
                    alt="Avatar" 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      console.error('Ошибка загрузки аватарки:', avatarPreview);
                      e.target.style.display = 'none';
                      setAvatarPreview(null);
                    }}
                  />
                ) : (
                  <User className="w-12 h-12" />
                )}
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-2 -right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg hover:bg-gray-100 transition-colors"
              >
                <Camera className="w-4 h-4 text-primary-600" />
              </button>
              {avatarPreview && (
                <button
                  onClick={handleAvatarDelete}
                  className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-white" />
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold">{user?.fullName}</h1>
              <div className="flex items-center gap-2 mt-2">
                <Shield className="w-4 h-4 text-primary-100" />
                <span className="text-primary-100">{getRoleText()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Информация */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900">Личная информация</h2>
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 text-primary-600 hover:text-primary-700"
              >
                <Edit2 className="w-4 h-4" />
                Редактировать
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="flex items-center gap-2 text-green-600 hover:text-green-700"
                >
                  <Save className="w-4 h-4" />
                  Сохранить
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="flex items-center gap-2 text-red-600 hover:text-red-700"
                >
                  <X className="w-4 h-4" />
                  Отмена
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
              <User className="w-5 h-5 text-gray-400" />
              <div className="flex-1">
                <p className="text-sm text-gray-500">ФИО</p>
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="input-field mt-1"
                  />
                ) : (
                  <p className="font-medium text-gray-900">{user?.fullName}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
              <Mail className="w-5 h-5 text-gray-400" />
              <div className="flex-1">
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium text-gray-900">{user?.email}</p>
              </div>
              <button
                onClick={() => setShowEmailModal(true)}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                Изменить
              </button>
            </div>

            {user?.role === 'student' && (
              <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                <div className="flex-1">
                  <p className="text-sm text-gray-500">Группа</p>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.group}
                      onChange={(e) => setFormData({ ...formData, group: e.target.value })}
                      className="input-field mt-1"
                      placeholder="ИС-101"
                    />
                  ) : (
                    <p className="font-medium text-gray-900">{user?.group || 'Не указана'}</p>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
              <Key className="w-5 h-5 text-gray-400" />
              <div className="flex-1">
                <p className="text-sm text-gray-500">Пароль</p>
                <p className="font-medium text-gray-900">••••••••</p>
              </div>
              <button
                onClick={() => setShowPasswordModal(true)}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                Изменить
              </button>
            </div>

            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
              <Calendar className="w-5 h-5 text-gray-400" />
              <div className="flex-1">
                <p className="text-sm text-gray-500">Дата регистрации</p>
                <p className="font-medium text-gray-900">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('ru-RU') : 'Не указана'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Модалка смены email */}
      {showEmailModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">Смена email</h3>
            
            {emailStep === 'request' ? (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Новый email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="input-field mt-1"
                    placeholder="new@email.com"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Подтверждение паролем</label>
                  <input
                    type="password"
                    value={emailPassword}
                    onChange={(e) => setEmailPassword(e.target.value)}
                    className="input-field mt-1"
                    placeholder="Введите текущий пароль"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleEmailRequest}
                    disabled={loading}
                    className="btn-primary flex-1"
                  >
                    Отправить код
                  </button>
                  <button
                    onClick={() => {
                      setShowEmailModal(false);
                      setEmailStep('request');
                      setNewEmail('');
                      setEmailCode('');
                      setEmailPassword('');
                    }}
                    className="btn-secondary"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-blue-50 p-3 rounded-xl">
                  <p className="text-sm text-blue-700">Код отправлен на {newEmail}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Код подтверждения</label>
                  <input
                    type="text"
                    value={emailCode}
                    onChange={(e) => setEmailCode(e.target.value)}
                    className="input-field mt-1"
                    placeholder="Введите 6-значный код"
                    maxLength="6"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleEmailConfirm}
                    disabled={loading}
                    className="btn-primary flex-1"
                  >
                    Подтвердить
                  </button>
                  <button
                    onClick={() => {
                      setShowEmailModal(false);
                      setEmailStep('request');
                    }}
                    className="btn-secondary"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Модалка смены пароля */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">Смена пароля</h3>
            
            {passwordStep === 'request' ? (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Текущий пароль</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="input-field mt-1"
                    placeholder="Введите текущий пароль"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handlePasswordRequest}
                    disabled={loading}
                    className="btn-primary flex-1"
                  >
                    Отправить код
                  </button>
                  <button
                    onClick={() => {
                      setShowPasswordModal(false);
                      setPasswordStep('request');
                    }}
                    className="btn-secondary"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-blue-50 p-3 rounded-xl">
                  <p className="text-sm text-blue-700">Код отправлен на {user?.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Код подтверждения</label>
                  <input
                    type="text"
                    value={passwordCode}
                    onChange={(e) => setPasswordCode(e.target.value)}
                    className="input-field mt-1"
                    placeholder="Введите 6-значный код"
                    maxLength="6"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Новый пароль</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="input-field mt-1"
                    placeholder="Минимум 6 символов"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handlePasswordConfirm}
                    disabled={loading}
                    className="btn-primary flex-1"
                  >
                    Изменить пароль
                  </button>
                  <button
                    onClick={() => {
                      setShowPasswordModal(false);
                      setPasswordStep('request');
                    }}
                    className="btn-secondary"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}

export default Profile;