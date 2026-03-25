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
    const { studentId, studentName, group, course = 1 } = req.body;
    
    // Проверяем, есть ли незавершённый опрос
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
    
    // Создаём новый опрос
    const survey = new Survey({
      studentId,
      studentName,
      group,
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
    
    // Сохраняем ответ
    survey.answers.push({
      questionId: questionIndex + 1,
      category: category.name,
      question: question,
      score: score
    });
    
    await survey.save();
    
    res.json({
      success: true,
      message: 'Ответ сохранён',
      progress: survey.answers.length,
      total: 75 // Всего 15 категорий × 5 вопросов = 75
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сохранения ответа', error: error.message });
  }
};

// Завершить опрос и получить результаты
exports.completeSurvey = async (req, res) => {
  try {
    const { surveyId } = req.body;
    
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      return res.status(404).json({ message: 'Опрос не найден' });
    }
    
    if (survey.answers.length !== 75) {
      return res.status(400).json({ 
        message: 'Опрос не завершён', 
        progress: survey.answers.length,
        total: 75 
      });
    }
    
    const results = survey.calculateResults();
    await survey.save();
    
    res.json({
      success: true,
      message: 'Опрос завершён',
      results: {
        totalScore: results.totalScore,
        overallLevel: results.overallLevel,
        categoryAverages: results.categoryAverages,
        survey
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка завершения опроса', error: error.message });
  }
};

// Получить историю опросов студента
exports.getStudentSurveys = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const surveys = await Survey.find({ 
      studentId, 
      isCompleted: true 
    }).sort({ completedAt: -1 });
    
    res.json({
      success: true,
      surveys
    });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка получения истории', error: error.message });
  }
};

// Получить результаты последнего опроса
exports.getLatestResults = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const latestSurvey = await Survey.findOne({ 
      studentId, 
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
    res.status(500).json({ message: 'Ошибка получения результатов', error: error.message });
  }
};