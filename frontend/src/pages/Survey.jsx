import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { ChevronLeft, ChevronRight, CheckCircle, Award, TrendingUp } from 'lucide-react';

function Survey() {
  const { user } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [currentCategory, setCurrentCategory] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [surveyId, setSurveyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [results, setResults] = useState(null);

  // Загрузка вопросов и начало опроса
  useEffect(() => {
    const initSurvey = async () => {
      try {
        // Получаем вопросы
        const questionsRes = await api.get('/api/survey/questions');
        setQuestions(questionsRes.data.questions);

        // Начинаем опрос
        const surveyRes = await api.post('/api/survey/start', {
          studentId: user._id,
          studentName: user.fullName,
          group: user.group || 'Не указана',
          course: 1
        });
        setSurveyId(surveyRes.data.survey._id);
        
        // Загружаем сохранённые ответы если есть
        if (surveyRes.data.survey.answers.length > 0) {
          const savedAnswers = {};
          surveyRes.data.survey.answers.forEach((answer, index) => {
            savedAnswers[index] = answer.score;
          });
          setAnswers(savedAnswers);
        }
      } catch (error) {
        console.error('Ошибка загрузки:', error);
      } finally {
        setLoading(false);
      }
    };

    initSurvey();
  }, [user]);

  const getCurrentQuestionData = () => {
    const category = questions[currentCategory];
    if (!category) return null;
    const questionText = category.questions[currentQuestion];
    const questionIndex = currentCategory * 5 + currentQuestion;
    return {
      categoryId: category.id,
      categoryName: category.name,
      questionIndex,
      questionText
    };
  };

  const handleScoreSelect = async (score) => {
    const questionData = getCurrentQuestionData();
    const answerKey = questionData.questionIndex;
    
    // Сохраняем локально
    setAnswers({ ...answers, [answerKey]: score });
    
    // Сохраняем на сервере
    try {
      await api.post('/api/survey/answer', {
        surveyId,
        categoryId: questionData.categoryId,
        questionIndex: currentQuestion,
        question: questionData.questionText,
        score
      });
    } catch (error) {
      console.error('Ошибка сохранения:', error);
    }
    
    // Переход к следующему вопросу
    if (currentQuestion < 4) {
      setCurrentQuestion(currentQuestion + 1);
    } else if (currentCategory < questions.length - 1) {
      setCurrentCategory(currentCategory + 1);
      setCurrentQuestion(0);
    } else {
      // Опрос завершён
      await completeSurvey();
    }
  };

  const completeSurvey = async () => {
    setSubmitting(true);
    try {
      const response = await api.post('/api/survey/complete', { surveyId });
      setResults(response.data.results);
      setCompleted(true);
    } catch (error) {
      console.error('Ошибка завершения:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const getProgress = () => {
    const total = questions.length * 5;
    const answered = Object.keys(answers).length;
    return (answered / total) * 100;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Загрузка опроса...</p>
        </div>
      </div>
    );
  }

  if (completed && results) {
    const getLevelText = (level) => {
      switch(level) {
        case 'high': return { text: 'Высокий', color: 'text-green-600', bg: 'bg-green-100' };
        case 'sufficient': return { text: 'Достаточный', color: 'text-blue-600', bg: 'bg-blue-100' };
        case 'medium': return { text: 'Средний', color: 'text-yellow-600', bg: 'bg-yellow-100' };
        default: return { text: 'Низкий', color: 'text-red-600', bg: 'bg-red-100' };
      }
    };
    
    const level = getLevelText(results.overallLevel);
    
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center mb-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Опрос завершён!</h1>
            <p className="text-gray-600">Спасибо за участие в оценке уровня воспитанности</p>
          </div>
          
          <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Award className="w-6 h-6 text-primary-600" />
              Общий результат
            </h2>
            
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-32 h-32 rounded-full bg-primary-100 mb-4">
                <span className="text-3xl font-bold text-primary-600">
                  {results.totalScore.toFixed(1)}
                </span>
              </div>
              <p className="text-gray-500">Средний балл (из 4)</p>
              <div className={`mt-2 inline-block px-4 py-2 rounded-full text-lg font-semibold ${level.bg} ${level.color}`}>
                {level.text} уровень
              </div>
            </div>
            
            <div className="border-t pt-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary-600" />
                Результаты по категориям
              </h3>
              <div className="space-y-4">
                {questions.map((category, idx) => {
                  const avg = results.categoryAverages[category.name] || 0;
                  const percentage = (avg / 4) * 100;
                  return (
                    <div key={idx}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-700">{category.name}</span>
                        <span className="font-medium text-gray-900">{avg.toFixed(1)} / 4</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-primary-600 rounded-full h-2 transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const questionData = getCurrentQuestionData();
  if (!questionData) return null;

  const progress = getProgress();

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Прогресс */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Прогресс опроса</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-primary-600 rounded-full h-2 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        
        {/* Карточка вопроса */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-6 py-4">
            <h2 className="text-lg font-semibold text-white">
              {questionData.categoryName}
            </h2>
            <p className="text-primary-100 text-sm mt-1">
              Вопрос {currentQuestion + 1} из 5 в этой категории
            </p>
          </div>
          
          <div className="p-8">
            <h3 className="text-xl font-medium text-gray-900 mb-8 leading-relaxed">
              {questionData.questionText}
            </h3>
            
            <div className="space-y-3">
              <p className="text-sm text-gray-500 mb-4">Оцените по шкале от 1 до 4:</p>
              <div className="grid grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(score => (
                  <button
                    key={score}
                    onClick={() => handleScoreSelect(score)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      answers[questionData.questionIndex] === score
                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                        : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="text-2xl font-bold">{score}</div>
                    <div className="text-xs mt-1">
                      {score === 1 && 'Низкий'}
                      {score === 2 && 'Средний'}
                      {score === 3 && 'Достаточный'}
                      {score === 4 && 'Высокий'}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        
        {/* Навигация */}
        <div className="flex justify-between mt-6">
          <button
            onClick={() => {
              if (currentQuestion > 0) {
                setCurrentQuestion(currentQuestion - 1);
              } else if (currentCategory > 0) {
                setCurrentCategory(currentCategory - 1);
                setCurrentQuestion(4);
              }
            }}
            disabled={currentCategory === 0 && currentQuestion === 0}
            className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4" />
            Назад
          </button>
          
          <div className="text-sm text-gray-500">
            {currentCategory + 1} / {questions.length} категорий
          </div>
        </div>
      </div>
    </div>
  );
}

export default Survey;