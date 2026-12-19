const sqlite3 = require('better-sqlite3');
const db = new sqlite3('./database.db');

console.log('Проверка структуры базы данных...');

try {
    // Проверяем таблицы
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table';").all();
    console.log('Таблицы:', tables.map(t => t.name));
    
    // Проверяем содержимое таблиц
    console.log('\nПользователи:');
    const users = db.prepare('SELECT * FROM users;').all();
    console.log(users);
    
    console.log('\nЧаты:');
    const chats = db.prepare('SELECT * FROM chats;').all();
    console.log(chats);
    
    console.log('\nУчастники чатов:');
    const members = db.prepare('SELECT * FROM chat_members;').all();
    console.log(members);
    
    console.log('\nСообщения:');
    const messages = db.prepare('SELECT * FROM messages;').all();
    console.log(messages);
    
} catch (error) {
    console.error('Ошибка при проверке базы данных:', error.message);
}

db.close();