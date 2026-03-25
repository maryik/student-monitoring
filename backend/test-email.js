require('dotenv').config();
const { sendVerificationCode } = require('./config/email');

async function testEmail() {
  console.log('📧 Тестирование отправки email...');
  console.log('SMTP Host:', process.env.SMTP_HOST);
  console.log('SMTP User:', process.env.SMTP_USER);
  
  const testEmail = process.env.SMTP_USER; // Отправляем на свой же email
  const testCode = Math.floor(100000 + Math.random() * 900000).toString();
  
  try {
    await sendVerificationCode(testEmail, testCode, 'email');
    console.log('✅ Письмо успешно отправлено!');
    console.log(`📬 Проверьте почту: ${testEmail}`);
    console.log(`🔑 Тестовый код: ${testCode}`);
  } catch (error) {
    console.error('❌ Ошибка отправки:', error.message);
  }
}

testEmail();