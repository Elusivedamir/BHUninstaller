const sqlite3 = require('better-sqlite3');
const db = new sqlite3('./database.db');

console.log('Добавляем пользователя с ID=1 в чат 1...');

try {
    // Проверяем, есть ли уже пользователь 1 в чате 1
    const existingMember = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(1, 1);
    
    if (!existingMember) {
        // Добавляем пользователя 1 в чат 1
        const stmt = db.prepare('INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)');
        const result = stmt.run(1, 1);
        console.log('Добавлен пользователь 1 в чат 1. ID записи:', result.lastInsertRowid);
    } else {
        console.log('Пользователь 1 уже в чате 1');
    }
    
    // Проверяем результат
    const members = db.prepare('SELECT * FROM chat_members WHERE chat_id = 1;').all();
    console.log('Участники чата 1:', members);
    
} catch (error) {
    console.error('Ошибка при добавлении участника:', error.message);
}

db.close();