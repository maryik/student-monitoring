import React, { useState } from 'react';
import Layout from '../components/Layout';
import { 
  ClipboardList, 
  Star, 
  CheckCircle, 
  AlertCircle,
  TrendingUp,
  Calendar,
  Plus
} from 'lucide-react';

function Observations() {
  const [selectedStudent, setSelectedStudent] = useState('');

  const criteria = [
    { id: 1, name: 'Дисциплина', weight: 0.3, color: 'blue' },
    { id: 2, name: 'Активность', weight: 0.2, color: 'green' },
    { id: 3, name: 'Ответственность', weight: 0.25, color: 'purple' },
    { id: 4, name: 'Коммуникабельность', weight: 0.15, color: 'orange' },
    { id: 5, name: 'Лидерские качества', weight: 0.1, color: 'red' },
  ];

  const [ratings, setRatings] = useState({});

  const handleRatingChange = (criterionId, value) => {
    setRatings({ ...ratings, [criterionId]: value });
  };

  const calculateTotal = () => {
    let total = 0;
    criteria.forEach(criterion => {
      const rating = ratings[criterion.id] || 0;
      total += rating * criterion.weight;
    });
    return total.toFixed(2);
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Наблюдения</h1>
            <p className="text-gray-500 mt-1">Оценка уровня воспитанности студентов</p>
          </div>
          <button className="btn-primary flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Новое наблюдение
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl p-6 text-white">
            <ClipboardList className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-2xl font-bold">87</p>
            <p className="text-sm opacity-90">Всего наблюдений</p>
          </div>
          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-2xl p-6 text-white">
            <TrendingUp className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-2xl font-bold">+12%</p>
            <p className="text-sm opacity-90">Рост за месяц</p>
          </div>
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-2xl p-6 text-white">
            <CheckCircle className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-2xl font-bold">4.2</p>
            <p className="text-sm opacity-90">Средний балл</p>
          </div>
          <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl p-6 text-white">
            <Calendar className="w-8 h-8 mb-3 opacity-80" />
            <p className="text-2xl font-bold">28</p>
            <p className="text-sm opacity-90">Дней в семестре</p>
          </div>
        </div>

        {/* Observation Form */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Новая оценка</h2>
          
          <div className="space-y-6">
            {/* Student Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Выберите студента
              </label>
              <select 
                className="input-field"
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
              >
                <option value="">Выберите студента...</option>
                <option value="1">Иванов Иван (ИС-101)</option>
                <option value="2">Петрова Анна (ИС-101)</option>
                <option value="3">Сидоров Сергей (ИС-102)</option>
              </select>
            </div>

            {/* Criteria */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Критерии оценки</h3>
              {criteria.map(criterion => (
                <div key={criterion.id} className="border border-gray-200 rounded-xl p-4">
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <span className={`inline-block w-3 h-3 rounded-full bg-${criterion.color}-500 mr-2`} />
                      <span className="font-medium text-gray-900">{criterion.name}</span>
                      <span className="text-sm text-gray-500 ml-2">(вес: {criterion.weight * 100}%)</span>
                    </div>
                    <span className="text-lg font-semibold text-primary-600">
                      {ratings[criterion.id] || 0}/5
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        onClick={() => handleRatingChange(criterion.id, star)}
                        className={`flex-1 py-2 rounded-lg transition-all ${
                          ratings[criterion.id] >= star
                            ? 'bg-primary-600 text-white'
                            : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                        }`}
                      >
                        <Star className="w-5 h-5 mx-auto" fill={ratings[criterion.id] >= star ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Total Score */}
            <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-xl p-6">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-primary-700">Итоговый балл</p>
                  <p className="text-3xl font-bold text-primary-800">{calculateTotal()}</p>
                </div>
                <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-primary-600">
                      {Math.round((calculateTotal() / 5) * 100)}%
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button className="btn-primary w-full py-3">
              Сохранить наблюдение
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default Observations;