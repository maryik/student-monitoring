import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../services/api';
import { 
  Users, 
  TrendingUp, 
  Award, 
  Calendar,
  ArrowUp,
  ArrowDown,
  Activity,
  ClipboardList,
  CheckCircle,
  BarChart3,
  UsersRound,
  Clock,
  Trophy
} from 'lucide-react';

function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasSurveyResults, setHasSurveyResults] = useState(false);
  const [latestResults, setLatestResults] = useState(null);

  // Загрузка статистики для преподавателя/админа
  useEffect(() => {
    if (user?.role === 'teacher' || user?.role === 'admin') {
      loadDashboardStats();
    } else if (user?.role === 'student') {
      loadSurveyResults();
    }
  }, [user]);

  const loadDashboardStats = async () => {
    try {
      const response = await api.get('/api/dashboard/stats');
      setStats(response.data.stats);
    } catch (error) {
      console.error('Ошибка загрузки статистики:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSurveyResults = async () => {
    try {
      const response = await api.get(`/api/survey/results/${user._id}`);
      if (response.data.hasResults) {
        setHasSurveyResults(true);
        setLatestResults(response.data.results);
      }
    } catch (error) {
      console.error('Ошибка загрузки результатов:', error);
    } finally {
      setLoading(false);
    }
  };

  const getLevelInfo = (level) => {
    switch(level) {
      case 'high':
        return { text: 'Высокий', color: 'text-green-600', bg: 'bg-green-100' };
      case 'sufficient':
        return { text: 'Достаточный', color: 'text-blue-600', bg: 'bg-blue-100' };
      case 'medium':
        return { text: 'Средний', color: 'text-yellow-600', bg: 'bg-yellow-100' };
      default:
        return { text: 'Низкий', color: 'text-red-600', bg: 'bg-red-100' };
    }
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diffHours = Math.floor((now - d) / (1000 * 60 * 60));
    
    if (diffHours < 1) {
      return 'только что';
    } else if (diffHours < 24) {
      return `${diffHours} час${diffHours === 1 ? '' : 'а'} назад`;
    } else {
      return d.toLocaleDateString('ru-RU');
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </Layout>
    );
  }

  // Страница для студента
  if (user?.role === 'student') {
    return (
      <Layout>
        <div className="space-y-8">
          {/* Welcome Banner */}
          <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-8 text-white">
            <h1 className="text-3xl font-bold mb-2">
              Добро пожаловать, {user?.fullName?.split(' ')[0]}!
            </h1>
            <p className="text-primary-100">
              Следите за своим прогрессом и улучшайте результаты
            </p>
          </div>

          {/* Кнопка опроса */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button
              onClick={() => navigate('/survey')}
              className="bg-gradient-to-r from-green-500 to-green-600 rounded-2xl p-6 text-white text-left hover:shadow-xl transition-all group"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <ClipboardList className="w-12 h-12 mb-3 opacity-90" />
                  <h2 className="text-2xl font-bold mb-1">Пройти опрос</h2>
                  <p className="text-green-100 text-sm">
                    Оцените уровень своей воспитанности
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold">15</div>
                  <div className="text-xs opacity-80">категорий</div>
                  <div className="text-2xl font-bold mt-2">75</div>
                  <div className="text-xs opacity-80">вопросов</div>
                </div>
              </div>
            </button>

            {/* Результаты прошлого опроса */}
            {hasSurveyResults && latestResults && (
              <div className="bg-white rounded-2xl shadow-sm p-6 border-2 border-primary-100">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <h2 className="text-lg font-semibold text-gray-900">Ваш последний результат</h2>
                    </div>
                    <p className="text-gray-500 text-sm">
                      {new Date(latestResults.completedAt).toLocaleDateString('ru-RU')}
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary-600">
                      {latestResults.totalScore.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-500">из 4</div>
                  </div>
                </div>
                
                {(() => {
                  const levelInfo = getLevelInfo(latestResults.overallLevel);
                  return (
                    <div className={`${levelInfo.bg} rounded-xl p-3`}>
                      <p className={`text-sm font-semibold ${levelInfo.color}`}>
                        {levelInfo.text} уровень
                      </p>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      </Layout>
    );
  }

  // Страница для преподавателя/админа
  return (
    <Layout>
      <div className="space-y-8">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-8 text-white">
          <h1 className="text-3xl font-bold mb-2">
            Добро пожаловать, {user?.fullName?.split(' ')[0]}!
          </h1>
          <p className="text-primary-100">
            {user?.role === 'teacher' 
              ? 'Сегодня отличный день для наблюдений за студентами!'
              : 'Управляйте системой и отслеживайте прогресс'}
          </p>
        </div>

        {/* Основная статистика */}
        {stats && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-2xl shadow-sm p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-gray-500 text-sm">Всего студентов</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900">{stats.totalStudents}</p>
                <p className="text-xs text-gray-400 mt-1">активных</p>
              </div>

              <div className="bg-white rounded-2xl shadow-sm p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                    <UsersRound className="w-5 h-5 text-purple-600" />
                  </div>
                  <h3 className="text-gray-500 text-sm">Группы</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900">{stats.totalGroups}</p>
                <p className="text-xs text-gray-400 mt-1">всего групп</p>
              </div>

              <div className="bg-white rounded-2xl shadow-sm p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                  </div>
                  <h3 className="text-gray-500 text-sm">Средний балл</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900">{stats.avgTotalScore}</p>
                <p className="text-xs text-gray-400 mt-1">из 4 (по опросам)</p>
              </div>

              <div className="bg-white rounded-2xl shadow-sm p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                    <Award className="w-5 h-5 text-orange-600" />
                  </div>
                  <h3 className="text-gray-500 text-sm">Прошли опрос</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900">{stats.surveyParticipationRate}%</p>
                <p className="text-xs text-gray-400 mt-1">от всех студентов</p>
              </div>
            </div>

            {/* Распределение по уровням */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary-600" />
                Распределение по уровням воспитанности
              </h2>
              <div className="grid grid-cols-4 gap-4">
                {[
                  { level: 'high', label: 'Высокий', color: 'bg-green-500', count: stats.levelDistribution.high },
                  { level: 'sufficient', label: 'Достаточный', color: 'bg-blue-500', count: stats.levelDistribution.sufficient },
                  { level: 'medium', label: 'Средний', color: 'bg-yellow-500', count: stats.levelDistribution.medium },
                  { level: 'low', label: 'Низкий', color: 'bg-red-500', count: stats.levelDistribution.low }
                ].map(item => (
                  <div key={item.level} className="text-center">
                    <div className={`${item.color} rounded-xl p-3 text-white`}>
                      <div className="text-2xl font-bold">{item.count}</div>
                      <div className="text-xs">{item.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Последние прохождения */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary-600" />
                Последние прохождения (за 10 часов)
              </h2>
              {stats.recentSurveys.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Нет прохождений за последние 10 часов</p>
              ) : (
                <div className="space-y-3">
                  {stats.recentSurveys.map((survey, idx) => {
                    const levelInfo = getLevelInfo(survey.overallLevel);
                    return (
                      <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <div>
                          <p className="font-medium text-gray-900">{survey.studentName}</p>
                          <p className="text-sm text-gray-500">Группа {survey.group}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-primary-600">{survey.totalScore.toFixed(1)}</p>
                          <p className={`text-xs ${levelInfo.color}`}>{levelInfo.text}</p>
                          <p className="text-xs text-gray-400">{formatDate(survey.completedAt)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Топ студентов */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-500" />
                Топ-5 студентов по результатам
              </h2>
              <div className="space-y-3">
                {stats.topStudents.map((student, idx) => {
                  const levelInfo = getLevelInfo(student.overallLevel);
                  return (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center font-bold text-primary-600">
                          {idx + 1}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{student.studentName}</p>
                          <p className="text-sm text-gray-500">Группа {student.group}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-primary-600">{student.totalScore.toFixed(1)}</p>
                        <p className={`text-xs ${levelInfo.color}`}>{levelInfo.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}

export default Dashboard;