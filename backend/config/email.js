const nodemailer = require('nodemailer');

// Создаём транспорт
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true' || false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Проверка подключения
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Ошибка SMTP:', error.message);
  } else {
    console.log('✅ SMTP готов к отправке');
  }
});

// Отправка кода
const sendVerificationCode = async (email, code, type) => {
  const subject = type === 'email' 
    ? 'Подтверждение смены email — Smart Academy' 
    : 'Сброс пароля — Smart Academy';
  
  const html = `
    <div style="font-family: Arial; padding: 20px; background: #f4f4f4;">
      <div style="max-width: 500px; margin: 0 auto; background: white; border-radius: 10px; padding: 30px;">
        <h1 style="color: #4f46e5;">Smart Academy</h1>
        <p>Ваш код подтверждения: <strong style="font-size: 24px;">${code}</strong></p>
        <p>Код действителен 15 минут.</p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"Smart Academy" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to: email,
    subject: subject,
    html: html,
  });
};

module.exports = { sendVerificationCode };