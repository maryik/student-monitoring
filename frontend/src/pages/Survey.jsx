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
  const [error, setError] = useState(null);
  const [hasUnfinishedSurvey, setHasUnfinishedSurvey] = useState(false);

  // ИСПРАВЛЕНО: Проверка авторизации и загрузка опроса
  useEffect(() => {
    if (!user || !user._id) {
      setLoading(false);
      setError('Пользователь не авторизован');
      return;
    }
    initSurvey();
  }, [user]);

  const initSurvey = async () => {
    setLoading(true);
    setError(null);
    try {
      // Получаем вопросы
      const questionsRes = await api.get('/api/survey/questions');
      setQuestions(questionsRes.data.questions);

      // ВАЖНО: Используем studentId из данных пользователя
      // Если у пользователя нет studentId, используем его _id
      const studentId = user.studentId || user._id;
      const studentName = user.studentName || user.fullName || user.username || 'Студент';
      const group = user.group || user.groups?.[0] || 'Не указана';
      const course = user.course || 1;

      console.log('Начинаем опрос для студента:', { studentId, studentName, group, course });

      // Начинаем или продолжаем опрос
      const surveyRes = await api.post('/api/survey/start', {
        studentId: studentId,
        studentName: studentName,
        group: group,
        course: course
      });
      
      console.log('Ответ сервера:', surveyRes.data);
      
      setSurveyId(surveyRes.data.survey._id);
      
      // Проверяем, есть ли сохранённые ответы
      if (surveyRes.data.survey.answers && surveyRes.data.survey.answers.length > 0) {
        const savedAnswers = {};
        surveyRes.data.survey.answers.forEach((answer, index) => {
          savedAnswers[index] = answer.score;
        });
        setAnswers(savedAnswers);
        
        // Восстанавливаем прогресс - находим последний отвеченный вопрос
        const lastAnsweredIndex = surveyRes.data.survey.answers.length - 1;
        if (lastAnsweredIndex >= 0) {
          const categoryIndex = Math.floor(lastAnsweredIndex / 5);
          const questionIndex = lastAnsweredIndex % 5;
          setCurrentCategory(categoryIndex);
          setCurrentQuestion(questionIndex + 1); // Следующий вопрос
        }
        
        setHasUnfinishedSurvey(true);
      }
    } catch (error) {
      console.error('Ошибка загрузки:', error);
      setError('Не удалось загрузить опрос. Попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  const getCurrentQuestionData = () => {
    if (!questions.length) return null;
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
    if (!questionData) return;
    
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
    
    // Проверяем, был ли это последний вопрос
    const totalQuestions = questions.length * 5;
    const isLastQuestion = answerKey + 1 === totalQuestions;
    
    if (isLastQuestion) {
      await completeSurvey();
    } else if (currentQuestion < 4) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setCurrentCategory(currentCategory + 1);
      setCurrentQuestion(0);
    }
  };

  const completeSurvey = async () => {
    setSubmitting(true);
    try {
      const response = await api.post('/api/survey/complete', { surveyId });
      setResults(response.data.results);
      setCompleted(true);
      // Очищаем surveyId из localStorage если есть
      localStorage.removeItem('currentSurveyId');
    } catch (error) {
      console.error('Ошибка завершения:', error);
      setError('Ошибка при завершении опроса. Попробуйте ещё раз.');
    } finally {
      setSubmitting(false);
    }
  };

  const getProgress = () => {
    if (!questions.length) return 0;
    const total = questions.length * 5;
    const answered = Object.keys(answers).length;
    return (answered / total) * 100;
  };

  // Показываем ошибку, если пользователь не авторизован
  if (error && !questions.length) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-100 text-red-600 p-4 rounded-xl mb-4">
            <p className="font-medium">{error}</p>
          </div>
          <button 
            onClick={() => window.location.href = '/login'}
            className="btn-primary"
          >
            Перейти на страницу входа
          </button>
        </div>
      </div>
    );
  }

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
        case 'low': return { text: 'Низкий', color: 'text-red-600', bg: 'bg-red-100' };
        default: return { text: 'Средний', color: 'text-yellow-600', bg: 'bg-yellow-100' };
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
                  const avg = results.categoryAverages?.[category.name] || 0;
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

          <button
            onClick={() => window.location.href = '/dashboard'}
            className="w-full btn-primary"
          >
            Вернуться на главную
          </button>
        </div>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Вопросы не загружены</p>
        </div>
      </div>
    );
  }

  const questionData = getCurrentQuestionData();
  if (!questionData) return null;

  const progress = getProgress();

  // Показываем сообщение о продолжении опроса
  if (hasUnfinishedSurvey && Object.keys(answers).length > 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <p className="text-blue-800 text-center">
              🔄 Продолжаем опрос с того места, где вы остановились
            </p>
          </div>
          
          {/* Остальной JSX такой же как ниже */}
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
              {currentCategory === questions.length - 1 && currentQuestion === 4 && (
                <p className="text-primary-200 text-xs mt-2 font-medium">
                  ⭐ Это последний вопрос! После ответа увидете результат
                </p>
              )}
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
                      disabled={submitting}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        answers[questionData.questionIndex] === score
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                      } ${submitting ? 'opacity-50 cursor-not-allowed' : ''}`}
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
              disabled={(currentCategory === 0 && currentQuestion === 0) || submitting}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" />
              Назад
            </button>
            
            <div className="text-sm text-gray-500">
              {currentCategory + 1} / {questions.length} категорий
            </div>
          </div>

          {submitting && (
            <div className="mt-4 text-center">
              <div className="inline-flex items-center gap-2 text-primary-600">
                <div className="w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm">Завершаем опрос...</span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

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
            {currentCategory === questions.length - 1 && currentQuestion === 4 && (
              <p className="text-primary-200 text-xs mt-2 font-medium">
                ⭐ Это последний вопрос! После ответа увидете результат
              </p>
            )}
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
                    disabled={submitting}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      answers[questionData.questionIndex] === score
                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                        : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                    } ${submitting ? 'opacity-50 cursor-not-allowed' : ''}`}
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
            disabled={(currentCategory === 0 && currentQuestion === 0) || submitting}
            className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4" />
            Назад
          </button>
          
          <div className="text-sm text-gray-500">
            {currentCategory + 1} / {questions.length} категорий
          </div>
        </div>

        {submitting && (
          <div className="mt-4 text-center">
            <div className="inline-flex items-center gap-2 text-primary-600">
              <div className="w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm">Завершаем опрос...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Survey;