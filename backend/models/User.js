const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, sparse: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin', 'teacher'], default: 'student' },
  
  fullName: { type: String, required: true },
  studentName: { type: String },
  studentId: { type: String, unique: true, sparse: true },
  group: { type: String },
  course: { type: Number, default: 1 },
  avatar: { type: String, default: null },
  
  emailChangeRequest: {
    newEmail: String,
    code: String,
    expiresAt: Date
  },
  passwordResetRequest: {
    code: String,
    expiresAt: Date
  },
  
  createdAt: { type: Date, default: Date.now }
});

// ВСЕГДА хешируем пароль перед сохранением
userSchema.pre('save', async function(next) {
  // Если пароль не изменялся - пропускаем
  if (!this.isModified('password')) return next();
  
  // Если пароль уже является хешем bcrypt - пропускаем
  if (this.password && (this.password.startsWith('$2a$') || this.password.startsWith('$2b$'))) {
    console.log('⚠️ Пароль уже захэширован, пропускаем');
    return next();
  }
  
  // Хешируем пароль
  console.log(`🔐 Хешируем пароль для ${this.email}: ${this.password.substring(0, 10)}...`);
  this.password = await bcrypt.hash(this.password, 10);
  console.log(`✅ Результат хеширования: ${this.password.substring(0, 30)}...`);
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);