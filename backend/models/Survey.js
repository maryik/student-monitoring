const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: {
    type: Number,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  question: {
    type: String,
    required: true
  },
  score: {
    type: Number,
    min: 1,
    max: 4,
    required: true
  }
});

const surveySchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  studentName: {
    type: String,
    required: true
  },
  group: {
    type: String,
    required: true
  },
  course: {
    type: Number,
    default: 1,
    enum: [1, 2, 3, 4]
  },
  answers: [answerSchema],
  categoryAverages: {
    type: Map,
    of: Number
  },
  totalScore: {
    type: Number,
    default: 0
  },
  overallLevel: {
    type: String,
    enum: ['low', 'medium', 'sufficient', 'high'],
    default: 'medium'
  },
  completedAt: {
    type: Date,
    default: Date.now
  },
  isCompleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Метод для расчёта результатов
surveySchema.methods.calculateResults = function() {
  const categories = {};
  
  // Группируем ответы по категориям
  this.answers.forEach(answer => {
    if (!categories[answer.category]) {
      categories[answer.category] = {
        total: 0,
        count: 0
      };
    }
    categories[answer.category].total += answer.score;
    categories[answer.category].count += 1;
  });
  
  // Рассчитываем средние по категориям
  const categoryAverages = {};
  for (const [category, data] of Object.entries(categories)) {
    categoryAverages[category] = data.total / data.count;
  }
  
  // Рассчитываем общий балл (среднее арифметическое)
  const totalSum = this.answers.reduce((sum, a) => sum + a.score, 0);
  this.totalScore = totalSum / this.answers.length;
  
  // Определяем уровень воспитанности
  if (this.totalScore >= 3.5) {
    this.overallLevel = 'high';
  } else if (this.totalScore >= 2.5) {
    this.overallLevel = 'sufficient';
  } else if (this.totalScore >= 1.5) {
    this.overallLevel = 'medium';
  } else {
    this.overallLevel = 'low';
  }
  
  this.categoryAverages = categoryAverages;
  this.isCompleted = true;
  
  return {
    totalScore: this.totalScore,
    overallLevel: this.overallLevel,
    categoryAverages
  };
};

module.exports = mongoose.model('Survey', surveySchema);