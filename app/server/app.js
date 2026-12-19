const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const sqlite3 = require('better-sqlite3');
const cookieParser = require('cookie-parser');

const app = express();
const server = http.createServer(app);

// Настройка WebSocket
const wss = new WebSocket.Server({ server });

// Подключение к базе данных
const db = new sqlite3('./database.db');

// Создание таблицы пользователей, если её нет
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    is_business BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Middleware
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// API для регистрации
app.post('/api/register', (req, res) => {
  const { phone, password, is_business } = req.body;
  
  try {
    // Убедимся, что все значения корректны
    const phoneStr = String(phone);
    const passwordStr = String(password);
    const isBusiness = Boolean(is_business) ? 1 : 0; // Приведение к числовому формату для SQLite
    
    console.log('Пытаемся зарегистрировать:', { phone: phoneStr, password: passwordStr, is_business: isBusiness });
    
    const stmt = db.prepare('INSERT INTO users (phone, password_hash, is_business) VALUES (?, ?, ?)');
    const result = stmt.run(phoneStr, passwordStr, isBusiness);
    
    res.json({ 
      success: true, 
      user_id: result.lastInsertRowid,
      message: 'Пользователь зарегистрирован успешно'
    });
  } catch (error) {
    console.error('Ошибка регистрации:', error.message);
    console.error('Stack trace:', error.stack);
    res.status(400).json({ 
      success: false, 
      message: 'Ошибка регистрации', 
      error: error.message 
    });
  }
});

// API для входа
app.post('/api/login', (req, res) => {
  const { phone, password } = req.body;
  
  try {
    const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
    
    if (user && user.password_hash === password) {
      // Устанавливаем cookie сессии
      res.cookie('user_id', user.id, { maxAge: 900000, httpOnly: true });
      
      res.json({ 
        success: true, 
        user_id: user.id,
        is_business: user.is_business,
        message: 'Вход выполнен успешно'
      });
    } else {
      res.status(401).json({ 
        success: false, 
        message: 'Неверный телефон или пароль' 
      });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Ошибка входа' 
    });
  }
});

// Запуск сервера
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});

module.exports = { app, server, wss };