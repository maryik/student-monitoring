// controllers/dashboardController.js
const User = require('../models/User');
const Survey = require('../models/Survey');

// Получить статистику для дашборда
exports.getDashboardStats = async (req, res) => {
  try {
    console.log('🔄 Загрузка статистики дашборда...');
    
    // 1. Количество студентов (убираем isActive)
    const totalStudents = await User.countDocuments({ role: 'student' });
    console.log('📊 Всего студентов:', totalStudents);
    
    // 2. Количество групп (уникальные группы среди студентов)
    const groups = await User.distinct('group', { role: 'student', group: { $ne: null, $ne: '' } });
    const totalGroups = groups.length;
    console.log('📊 Всего групп:', totalGroups);
    
    // 3. Средний результат опросов по всем студентам
    const completedSurveys = await Survey.find({ isCompleted: true });
    console.log('📊 Завершенных опросов:', completedSurveys.length);
    
    let avgTotalScore = 0;
    if (completedSurveys.length > 0) {
      const totalSum = completedSurveys.reduce((sum, survey) => sum + (survey.totalScore || 0), 0);
      avgTotalScore = totalSum / completedSurveys.length;
    }
    
    // 4. Процент студентов, прошедших опрос
    const studentsWithSurveys = await Survey.distinct('studentId', { isCompleted: true });
    const surveyParticipationRate = totalStudents > 0 
      ? (studentsWithSurveys.length / totalStudents) * 100 
      : 0;
    
    // 5. Распределение по уровням воспитанности
    const levelDistribution = {
      high: await Survey.countDocuments({ isCompleted: true, overallLevel: 'high' }),
      sufficient: await Survey.countDocuments({ isCompleted: true, overallLevel: 'sufficient' }),
      medium: await Survey.countDocuments({ isCompleted: true, overallLevel: 'medium' }),
      low: await Survey.countDocuments({ isCompleted: true, overallLevel: 'low' })
    };
    console.log('📊 Распределение по уровням:', levelDistribution);
    
    // 6. Последние прохождения опросов (за последние 10 часов)
    const tenHoursAgo = new Date(Date.now() - 10 * 60 * 60 * 1000);
    const recentSurveys = await Survey.find({
      isCompleted: true,
      completedAt: { $gte: tenHoursAgo }
    })
    .sort({ completedAt: -1 })
    .limit(10)
    .select('studentName group totalScore overallLevel completedAt');
    
    // 7. Топ-5 студентов с лучшими результатами
    // Получаем последний опрос каждого студента
    const allStudents = await User.find({ role: 'student' }).select('_id fullName group');
    const topStudentsList = [];
    
    for (const student of allStudents) {
      const latestSurvey = await Survey.findOne({ 
        studentId: student._id.toString(), 
        isCompleted: true 
      }).sort({ completedAt: -1 });
      
      if (latestSurvey) {
        topStudentsList.push({
          studentName: student.fullName,
          group: student.group || '—',
          totalScore: latestSurvey.totalScore || 0,
          overallLevel: latestSurvey.overallLevel || 'medium',
          completedAt: latestSurvey.completedAt
        });
      }
    }
    
    // Сортируем по убыванию балла и берем топ-5
    const topStudents = topStudentsList
      .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0))
      .slice(0, 5);
    console.log('📊 Топ студентов:', topStudents.length);
    
    // 8. Статистика по категориям (средние баллы по всем опросам)
    const categoryStats = {};
    completedSurveys.forEach(survey => {
      let categoryAverages = survey.categoryAverages;
      
      // Если это Map (Mongoose Map), конвертируем в объект
      if (categoryAverages && typeof categoryAverages.toObject === 'function') {
        categoryAverages = categoryAverages.toObject();
      }
      
      if (categoryAverages && typeof categoryAverages === 'object') {
        for (const [category, score] of Object.entries(categoryAverages)) {
          if (!categoryStats[category]) {
            categoryStats[category] = { total: 0, count: 0 };
          }
          categoryStats[category].total += score;
          categoryStats[category].count += 1;
        }
      }
    });
    
    const averageCategoryScores = {};
    for (const [category, data] of Object.entries(categoryStats)) {
      averageCategoryScores[category] = Number((data.total / data.count).toFixed(2));
    }
    
    // Преобразуем recentSurveys в формат с readable датой
    const formattedRecentSurveys = recentSurveys.map(survey => ({
      studentName: survey.studentName,
      group: survey.group,
      totalScore: survey.totalScore,
      overallLevel: survey.overallLevel,
      completedAt: survey.completedAt,
      formattedDate: formatRelativeTime(survey.completedAt)
    }));
    
    res.json({
      success: true,
      stats: {
        totalStudents,
        totalGroups,
        avgTotalScore: avgTotalScore.toFixed(2),
        surveyParticipationRate: surveyParticipationRate.toFixed(1),
        levelDistribution,
        recentSurveys: formattedRecentSurveys,
        topStudents,
        averageCategoryScores
      }
    });
  } catch (error) {
    console.error('❌ Ошибка получения статистики:', error);
    res.status(500).json({ message: 'Ошибка получения статистики', error: error.message });
  }
};

// Получить динамику опросов по дням (для графика)
exports.getSurveyTrend = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    const surveys = await Survey.find({
      isCompleted: true,
      completedAt: { $gte: startDate }
    }).sort({ completedAt: 1 });
    
    // Группируем по дням
    const dailyData = {};
    surveys.forEach(survey => {
      const date = survey.completedAt.toISOString().split('T')[0];
      if (!dailyData[date]) {
        dailyData[date] = { count: 0, totalScore: 0 };
      }
      dailyData[date].count += 1;
      dailyData[date].totalScore += survey.totalScore || 0;
    });
    
    const trend = Object.entries(dailyData).map(([date, data]) => ({
      date,
      count: data.count,
      avgScore: (data.totalScore / data.count).toFixed(2)
    }));
    
    res.json({ success: true, trend });
  } catch (error) {
    console.error('❌ Ошибка получения динамики:', error);
    res.status(500).json({ message: 'Ошибка получения динамики', error: error.message });
  }
};

// Вспомогательная функция для форматирования относительного времени
function formatRelativeTime(date) {
  const now = new Date();
  const diffMs = now - new Date(date);
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  
  if (diffMinutes < 1) {
    return 'только что';
  } else if (diffMinutes < 60) {
    return `${diffMinutes} мин назад`;
  } else if (diffHours < 24) {
    return `${diffHours} ч назад`;
  } else {
    return new Date(date).toLocaleDateString('ru-RU');
  }
}