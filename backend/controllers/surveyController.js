const Survey = require('../models/Survey');
const questions = require('../data/questions');

// Получить все вопросы
exports.getQuestions = async (req, res) => {
  try {
    res.json({
      success: true,
      questions: questions.categories
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка получения вопросов', error: error.message });
  }
};

// Начать новый опрос
exports.startSurvey = async (req, res) => {
  try {
    // Берём данные из req.user (если есть) или из тела запроса
    const studentId = req.user?.studentId || req.body.studentId;
    const studentName = req.user?.studentName || req.body.studentName;
    const group = req.user?.group || req.body.group;
    const course = req.user?.course || req.body.course || 1;
    
    if (!studentId) {
      return res.status(400).json({ message: 'studentId обязателен' });
    }
    
    const existingSurvey = await Survey.findOne({ 
      studentId, 
      isCompleted: false 
    });
    
    if (existingSurvey) {
      return res.json({
        success: true,
        survey: existingSurvey,
        message: 'Продолжение незавершённого опроса'
      });
    }
    
    const survey = new Survey({
      studentId,
      studentName: studentName || 'Студент',
      group: group || 'Не указана',
      course,
      answers: [],
      isCompleted: false
    });
    
    await survey.save();
    
    res.json({
      success: true,
      survey,
      message: 'Опрос начат'
    });
  } catch (error) {
    console.error('Ошибка начала опроса:', error);
    res.status(500).json({ message: 'Ошибка начала опроса', error: error.message });
  }
};

// Сохранить ответ
exports.saveAnswer = async (req, res) => {
  try {
    const { surveyId, categoryId, questionIndex, question, score } = req.body;
    
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      return res.status(404).json({ message: 'Опрос не найден' });
    }
    
    const category = questions.categories.find(c => c.id === categoryId);
    if (!category) {
      return res.status(400).json({ message: 'Категория не найдена' });
    }
    
    survey.answers.push({
      questionId: questionIndex + 1,
      category: category.name,
      question: question,
      score: score
    });
    
    await survey.save();
    
    const totalQuestions = questions.categories.reduce((sum, cat) => sum + cat.questions.length, 0);
    
    res.json({
      success: true,
      message: 'Ответ сохранён',
      progress: survey.answers.length,
      total: totalQuestions
    });
  } catch (error) {
    console.error('Ошибка сохранения ответа:', error);
    res.status(500).json({ message: 'Ошибка сохранения ответа', error: error.message });
  }
};

// Завершить опрос
exports.completeSurvey = async (req, res) => {
  try {
    const { surveyId } = req.body;
    
    if (!surveyId) {
      return res.status(400).json({ message: 'surveyId обязателен' });
    }
    
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      return res.status(404).json({ message: 'Опрос не найден' });
    }
    
    const totalQuestions = questions.categories.reduce((sum, cat) => sum + cat.questions.length, 0);
    
    if (survey.answers.length !== totalQuestions) {
      return res.status(400).json({ 
        message: `Опрос не завершён. Отвечено ${survey.answers.length} из ${totalQuestions} вопросов`, 
        progress: survey.answers.length,
        total: totalQuestions 
      });
    }
    
    const categories = {};
    survey.answers.forEach(answer => {
      if (!categories[answer.category]) {
        categories[answer.category] = { total: 0, count: 0 };
      }
      categories[answer.category].total += answer.score;
      categories[answer.category].count += 1;
    });
    
    const categoryAverages = {};
    for (const [category, data] of Object.entries(categories)) {
      categoryAverages[category] = Number((data.total / data.count).toFixed(2));
    }
    
    const totalSum = survey.answers.reduce((sum, a) => sum + a.score, 0);
    const totalScore = Number((totalSum / survey.answers.length).toFixed(2));
    
    let overallLevel = 'medium';
    if (totalScore >= 3.5) overallLevel = 'high';
    else if (totalScore >= 2.5) overallLevel = 'sufficient';
    else if (totalScore >= 1.5) overallLevel = 'medium';
    else overallLevel = 'low';
    
    survey.totalScore = totalScore;
    survey.overallLevel = overallLevel;
    survey.categoryAverages = categoryAverages;
    survey.isCompleted = true;
    survey.completedAt = new Date();
    
    await survey.save();
    
    res.json({
      success: true,
      message: 'Опрос завершён',
      results: {
        totalScore: survey.totalScore,
        overallLevel: survey.overallLevel,
        categoryAverages: survey.categoryAverages
      }
    });
  } catch (error) {
    console.error('Ошибка завершения опроса:', error);
    res.status(500).json({ message: 'Ошибка завершения опроса', error: error.message });
  }
};

// Получить результаты последнего опроса
exports.getLatestResults = async (req, res) => {
  try {
    const { studentId } = req.params;
    const actualStudentId = studentId || req.user?.studentId;
    
    if (!actualStudentId || actualStudentId === 'undefined') {
      return res.json({
        success: true,
        hasResults: false,
        message: 'ID студента не указан'
      });
    }
    
    const latestSurvey = await Survey.findOne({ 
      studentId: actualStudentId, 
      isCompleted: true 
    }).sort({ completedAt: -1 });
    
    if (!latestSurvey) {
      return res.json({
        success: true,
        hasResults: false,
        message: 'Нет завершённых опросов'
      });
    }
    
    res.json({
      success: true,
      hasResults: true,
      results: {
        totalScore: latestSurvey.totalScore,
        overallLevel: latestSurvey.overallLevel,
        categoryAverages: latestSurvey.categoryAverages,
        completedAt: latestSurvey.completedAt
      }
    });
  } catch (error) {
    console.error('Ошибка получения результатов:', error);
    res.status(500).json({ message: 'Ошибка получения результатов', error: error.message });
  }
};

// Получить все опросы студента
exports.getStudentSurveys = async (req, res) => {
  try {
    const { studentId } = req.params;
    const actualStudentId = studentId || req.user?.studentId;
    
    if (!actualStudentId || actualStudentId === 'undefined') {
      return res.json({
        success: true,
        surveys: [],
        message: 'ID студента не указан'
      });
    }
    
    const surveys = await Survey.find({ 
      studentId: actualStudentId
    }).sort({ createdAt: -1 });
    
    res.json({
      success: true,
      surveys: surveys.map(survey => ({
        id: survey._id,
        isCompleted: survey.isCompleted,
        totalScore: survey.totalScore,
        overallLevel: survey.overallLevel,
        completedAt: survey.completedAt,
        createdAt: survey.createdAt,
        answersCount: survey.answers.length
      }))
    });
  } catch (error) {
    console.error('Ошибка получения опросов студента:', error);
    res.status(500).json({ message: 'Ошибка получения опросов', error: error.message });
  }
};