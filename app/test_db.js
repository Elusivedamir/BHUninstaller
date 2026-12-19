const sqlite3 = require('better-sqlite3');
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

// Проверим существующих пользователей
const users = db.prepare('SELECT * FROM users').all();
console.log('Существующие пользователи:', users);

// Добавим нового пользователя
try {
  const stmt = db.prepare('INSERT INTO users (phone, password_hash, is_business) VALUES (?, ?, ?)');
  const result = stmt.run('79123456780', 'testpass', true);
  console.log('Успешно зарегистрирован пользователь с ID:', result.lastInsertRowid);
} catch (error) {
  console.log('Ошибка регистрации:', error.message);
}

// Проверим всех пользователей
const allUsers = db.prepare('SELECT * FROM users').all();
console.log('Все пользователи:', allUsers);

db.close();