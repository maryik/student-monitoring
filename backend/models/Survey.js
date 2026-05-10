// models/Survey.js
const mongoose = require('mongoose');

const surveySchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  group: { type: String, required: true },
  course: { type: Number, default: 1 },
  answers: [{
    questionId: Number,
    category: String,
    question: String,
    score: Number,
    answeredAt: { type: Date, default: Date.now }
  }],
  totalScore: Number,
  overallLevel: String,
  categoryAverages: mongoose.Schema.Types.Mixed,
  isCompleted: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  completedAt: Date
});

module.exports = mongoose.model('Survey', surveySchema);