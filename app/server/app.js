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

// Идемпотентная миграция для добавления поля allow_business_proposals
try {
  const columns = db.prepare('PRAGMA table_info(users)').all();
  const columnNames = columns.map(col => col.name);
  
  if (!columnNames.includes('allow_business_proposals')) {
    db.exec('ALTER TABLE users ADD COLUMN allow_business_proposals BOOLEAN DEFAULT FALSE');
    console.log('Добавлено поле allow_business_proposals в таблицу users');
  }
} catch (error) {
  console.error('Ошибка миграции базы данных:', error.message);
}

// Миграция для пункта 38: таблицы бизнес-предложений
try {
  const proposalColumns = db.prepare('PRAGMA table_info(business_proposals)').all();
  if (proposalColumns.length === 0) {
    db.exec(`CREATE TABLE business_proposals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      direction TEXT DEFAULT 'general', -- 'invoice'/'quotation'/'general'
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
    console.log('Таблица business_proposals создана');
  }

} catch (error) {
  console.error('Ошибка создания таблицы business_proposals:', error.message);
}

// Таблица proposal_messages
try {
  const msgColumns = db.prepare('PRAGMA table_info(proposal_messages)').all();
  if (msgColumns.length === 0) {
    db.exec(`CREATE TABLE proposal_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      proposal_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (proposal_id) REFERENCES business_proposals(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
    console.log('Таблица proposal_messages создана');
  }
} catch (error) {
  console.error('Ошибка создания таблицы proposal_messages:', error.message);
}

// Создание таблиц, если их нет
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    is_business BOOLEAN DEFAULT FALSE,
    allow_business_proposals BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Создание таблицы чатов
db.exec(`
  CREATE TABLE IF NOT EXISTS chats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    type TEXT NOT NULL, -- 'personal' или 'group'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_by INTEGER,
    FOREIGN KEY (created_by) REFERENCES users(id)
  )
`);

// Создание таблицы участников чатов
db.exec(`
  CREATE TABLE IF NOT EXISTS chat_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(chat_id, user_id)
  )
`);

// Создание таблицы сообщений
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
  )
`);

// Middleware
app.use(express.static(path.join(__dirname, '../public')));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// WebSocket обработка
wss.on('connection', (ws, req) => {
  console.log('Новое WebSocket соединение');
  
  // Получаем user_id из cookies
  const cookies = {};
  if (req.headers.cookie) {
    req.headers.cookie.split(';').forEach(cookie => {
      const parts = cookie.trim().split('=');
      cookies[parts[0]] = parts[1];
    });
  }
  
  const userId = cookies.user_id;
  
  if (!userId) {
    ws.close();
    return;
  }
  
  // Сохраняем user_id в WebSocket соединении
  ws.userId = userId;
  
  // Отправляем список активных пользователей при подключении
  const activeUsers = Array.from(wss.clients)
    .filter(client => client.userId && client !== ws)
    .map(client => client.userId);
  
  ws.send(JSON.stringify({
    type: 'active_users',
    users: activeUsers
  }));
  
  // Рассылка уведомления о новом пользователе
  wss.clients.forEach(client => {
    if (client !== ws && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({
        type: 'user_connected',
        user_id: userId
      }));
    }
  });
  
  // Обработка сообщений от клиента
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      switch (data.type) {
        case 'send_message':
          handleSendMessage(ws, data);
          break;
        case 'like_message':
          handleLikeMessage(ws, data);
          break;
        default:
          console.log('Неизвестный тип сообщения:', data.type);
      }
    } catch (error) {
      console.error('Ошибка обработки WebSocket сообщения:', error);
    }
  });
  
  // Обработка закрытия соединения
  ws.on('close', () => {
    console.log('WebSocket соединение закрыто');
    
    // Рассылка уведомления о отключении пользователя
    wss.clients.forEach(client => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({
          type: 'user_disconnected',
          user_id: userId
        }));
      }
    });
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket ошибка:', error);
  });
});

// Обработка отправки сообщения
function handleSendMessage(ws, data) {
  const { chat_id, content } = data;
  
  if (!chat_id || !content) return;
  
  try {
    // Проверяем, что пользователь является участником чата
    const memberCheck = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(chat_id, ws.userId);
    
    if (!memberCheck) {
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Нет доступа к чату'
      }));
      return;
    }
    
    const stmt = db.prepare('INSERT INTO messages (chat_id, sender_id, content) VALUES (?, ?, ?)');
    const result = stmt.run(chat_id, ws.userId, content);
    
    // Получаем отправленное сообщение с информацией о пользователе
    const message = db.prepare(`
      SELECT m.*, u.phone as sender_phone
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.id = ?
    `).get(result.lastInsertRowid);
    
    // Рассылаем сообщение всем участникам чата
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        // Проверяем, что пользователь является участником чата
        const memberCheck = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(chat_id, client.userId);
        if (memberCheck) {
          client.send(JSON.stringify({
            type: 'new_message',
            message: message
          }));
        }
      }
    });
    
  } catch (error) {
    console.error('Ошибка отправки сообщения:', error.message);
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Ошибка отправки сообщения'
    }));
  }
}

// Обработка лайка сообщения
function handleLikeMessage(ws, data) {
  const { message_id } = data;
  
  if (!message_id) return;
  
  try {
    // Получаем информацию о сообщении
    const message = db.prepare(`
      SELECT m.*, u.phone as sender_phone
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.id = ?
    `).get(message_id);
    
    if (!message) {
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Сообщение не найдено'
      }));
      return;
    }
    
    // Проверяем, что пользователь является участником чата
    const memberCheck = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(message.chat_id, ws.userId);
    
    if (!memberCheck) {
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Нет доступа к чату'
      }));
      return;
    }
    
    // Рассылаем уведомление о лайке всем участникам чата
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        // Проверяем, что пользователь является участником чата
        const memberCheck = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(message.chat_id, client.userId);
        if (memberCheck) {
          client.send(JSON.stringify({
            type: 'message_liked',
            message_id: message_id,
            liker_id: ws.userId
          }));
        }
      }
    });
    
  } catch (error) {
    console.error('Ошибка обработки лайка:', error.message);
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Ошибка обработки лайка'
    }));
  }
}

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
    
    // Устанавливаем cookie сессии при регистрации
    res.cookie('user_id', result.lastInsertRowid, { maxAge: 86400000, httpOnly: false });
    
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
      res.cookie('user_id', user.id, { maxAge: 86400000, httpOnly: false });
      
      res.json({ 
        success: true, 
        user_id: user.id,
        is_business: user.is_business,
        allow_business_proposals: user.allow_business_proposals,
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

// API для обновления настроек профиля
app.put('/api/profile/settings', (req, res) => {
  const user_id = req.cookies.user_id;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    const { allow_business_proposals } = req.body;
    
    // Преобразуем булево значение в число для SQLite
    const allowValue = allow_business_proposals ? 1 : 0;
    
    // Обновляем настройки пользователя
    const stmt = db.prepare('UPDATE users SET allow_business_proposals = ? WHERE id = ?');
    const result = stmt.run(allowValue, user_id);
    
    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: 'Пользователь не найден' });
    }
    
    res.json({ 
      success: true, 
      message: 'Настройки обновлены успешно',
      allow_business_proposals: allow_business_proposals
    });
  } catch (error) {
    console.error('Ошибка обновления настроек:', error.message);
    res.status(500).json({ 
      success: false, 
      message: 'Ошибка обновления настроек' 
    });
  }
});

// API для сохранения интересов пользователя
app.post('/api/set-interests', (req, res) => {
  const user_id = req.cookies.user_id;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    const { interests } = req.body; // массив строк: ['tech', 'business', ...]
    
    if (!Array.isArray(interests)) {
      return res.status(400).json({ success: false, message: 'Интересы должны быть массивом' });
    }
    
    // Миграция: создание таблицы interests
    const columns = db.prepare('PRAGMA table_info(interests)').all();
    if (columns.length === 0) {
      db.exec(`CREATE TABLE interests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        interest_value TEXT NOT NULL,
        selected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(user_id, interest_value)
      )`);
    } else {
      const existing = db.prepare('SELECT * FROM interests LIMIT 1').get();
      if (!existing) {
        db.exec(`CREATE TABLE interests (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          interest_value TEXT NOT NULL,
          selected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          UNIQUE(user_id, interest_value)
        )`);
      }
    }
    
    // Очищаем старые интересы и вставляем новые
    db.exec('DELETE FROM interests WHERE user_id = ?', user_id);
    
    const insertStmt = db.prepare('INSERT INTO interests (user_id, interest_value) VALUES (?, ?)');
    interests.forEach(interest => {
      insertStmt.run(user_id, interest);
    });
    
    res.json({ 
      success: true, 
      message: 'Интересы сохранены',
      saved_interests: interests.length 
    });
  } catch (error) {
    console.error('Ошибка сохранения интересов:', error.message);
    res.status(500).json({ 
      success: false, 
      message: 'Ошибка сохранения интересов' 
    });
  }
});

// API для получения списка чатов пользователя
app.get('/api/chats', (req, res) => {
  const user_id = req.cookies.user_id;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    const chats = db.prepare(`
      SELECT c.*, u.phone as creator_phone
      FROM chats c
      LEFT JOIN users u ON c.created_by = u.id
      WHERE c.id IN (SELECT chat_id FROM chat_members WHERE user_id = ?)
      ORDER BY c.created_at DESC
    `).all(user_id);
    
    res.json({ success: true, chats });
  } catch (error) {
    console.error('Ошибка получения чатов:', error.message);
    res.status(500).json({ success: false, message: 'Ошибка получения чатов' });
  }
});

// API для создания нового чата
app.post('/api/chats', (req, res) => {
  const user_id = req.cookies.user_id;
  const { name, type, member_ids } = req.body;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    // Создаем чат
    const chatStmt = db.prepare('INSERT INTO chats (name, type, created_by) VALUES (?, ?, ?)');
    const chatResult = chatStmt.run(name || null, type || 'personal', user_id);
    const chat_id = chatResult.lastInsertRowid;
    
    // Добавляем создателя в чат
    const memberStmt = db.prepare('INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)');
    memberStmt.run(chat_id, user_id);
    
    // Добавляем других участников, если они указаны
    if (Array.isArray(member_ids) && member_ids.length > 0) {
      member_ids.forEach(member_id => {
        if (member_id !== user_id) {
          try {
            memberStmt.run(chat_id, member_id);
          } catch (error) {
            // Игнорируем ошибки при добавлении участников (например, если они уже есть)
            console.log('Ошибка при добавлении участника:', error.message);
          }
        }
      });
    }
    
    res.json({ 
      success: true, 
      chat_id,
      message: 'Чат создан успешно'
    });
  } catch (error) {
    console.error('Ошибка создания чата:', error.message);
    res.status(500).json({ success: false, message: 'Ошибка создания чата' });
  }
});

// API для отправки сообщения
app.post('/api/messages', (req, res) => {
  const user_id = req.cookies.user_id;
  const { chat_id, content } = req.body;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    // Проверяем, что пользователь является участником чата
    const memberCheck = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(chat_id, user_id);
    
    if (!memberCheck) {
      return res.status(403).json({ success: false, message: 'Нет доступа к чату' });
    }
    
    const stmt = db.prepare('INSERT INTO messages (chat_id, sender_id, content) VALUES (?, ?, ?)');
    const result = stmt.run(chat_id, user_id, content);
    
    res.json({ 
      success: true, 
      message_id: result.lastInsertRowid,
      message: 'Сообщение отправлено'
    });
  } catch (error) {
    console.error('Ошибка отправки сообщения:', error.message);
    res.status(500).json({ success: false, message: 'Ошибка отправки сообщения' });
  }
});

// API для получения сообщений из чата
app.get('/api/chats/:chat_id/messages', (req, res) => {
  const user_id = req.cookies.user_id;
  const chat_id = req.params.chat_id;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    // Проверяем, что пользователь является участником чата
    const memberCheck = db.prepare('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?').get(chat_id, user_id);
    
    if (!memberCheck) {
      return res.status(403).json({ success: false, message: 'Нет доступа к чату' });
    }
    
    const messages = db.prepare(`
      SELECT m.*, u.phone as sender_phone
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.chat_id = ?
      ORDER BY m.created_at ASC
    `).all(chat_id);
    
    res.json({ success: true, messages });
  } catch (error) {
    console.error('Ошибка получения сообщений:', error.message);
    res.status(500).json({ success: false, message: 'Ошибка получения сообщений' });
  }
});

// API для получения списка бизнес-предложений
app.get('/api/proposals', (req, res) => {
  const user_id = req.cookies.user_id;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    const proposals = db.prepare(`
      SELECT id, user_id as business_user_id, name, description, direction, created_at
      FROM business_proposals
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(user_id);
    
    // Добавляем информацию о пользователе для каждого предложения
    const proposalsWithUser = proposals.map(proposal => {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(proposal.business_user_id);
      return {
        ...proposal,
        business_user: {
          phone: user.phone,
          is_business: user.is_business
        }
      };
    });
    
    res.json({ success: true, proposals: proposalsWithUser });
  } catch (error) {
    console.error('Ошибка получения предложений:', error.message);
    res.status(500).json({ success: false, message: 'Ошибка получения предложений' });
  }
});

// API для создания нового бизнес-предложения
app.post('/api/proposals', (req, res) => {
  const user_id = req.cookies.user_id;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    const { name, description, direction } = req.body;
    
    if (!name || !description) {
      return res.status(400).json({ 
        success: false, 
        message: 'Требуется название и описание предложения', 
        errors: ['missing name', 'missing description'].filter(Boolean) 
      });
    }
    
    // Если direction не указан, используем default
    const dir = direction || 'general';
    const validDirections = ['invoice', 'quotation', 'general'];
    
    if (!validDirections.includes(dir)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Неверный тип направления. Допустимы: invoice (инвойс), quotation (квотация), general (общее)',
        valid_directions: validDirections
      });
    }
    
    const stmt = db.prepare(`INSERT INTO business_proposals (user_id, name, description, direction) VALUES (?, ?, ?, ?)`);
    const result = stmt.run(user_id, name, description, dir);
    
    res.json({ 
      success: true, 
      message: 'Предложение создано',
      proposal_id: result.lastInsertRowid 
    });
  } catch (error) {
    console.error('Ошибка создания предложения:', error.message);
    res.status(500).json({ success: false, message: 'Ошибка создания предложения' });
  }
});

// API для получения сообщений бизнес-предложения
app.get('/api/proposals/:proposal_id/messages', (req, res) => {
  const user_id = req.cookies.user_id;
  const proposal_id = req.params.proposal_id;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    // Проверяем, существует ли предложение и принадлежит ли пользователю
    const proposalCheck = db.prepare('SELECT id FROM business_proposals WHERE id = ? AND user_id = ?').get(proposal_id, user_id);
    
    if (!proposalCheck) {
      return res.status(404).json({ success: false, message: 'Предложение не найдено или нет доступа' });
    }
    
    const messages = db.prepare(`
      SELECT pm.*, u.phone as sender_phone
      FROM proposal_messages pm
      JOIN users u ON pm.sender_id = u.id
      WHERE pm.proposal_id = ?
      ORDER BY pm.created_at ASC
    `).all(proposal_id);
    
    res.json({ success: true, messages });
  } catch (error) {
    console.error('Ошибка получения сообщений предложения:', error.message);
    res.status(500).json({ success: false, message: 'Ошибка получения сообщений' });
  }
});

// API для отправки сообщения в предложение
app.post('/api/proposals/:proposal_id/messages', (req, res) => {
  const user_id = req.cookies.user_id;
  const proposal_id = req.params.proposal_id;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    // Проверяем, существует ли предложение и принадлежит ли пользователю
    const proposalCheck = db.prepare('SELECT id FROM business_proposals WHERE id = ? AND user_id = ?').get(proposal_id, user_id);
    
    if (!proposalCheck) {
      return res.status(404).json({ success: false, message: 'Предложение не найдено или нет доступа' });
    }
    
    const { content } = req.body;
    
    if (!content || typeof content !== 'string') {
      return res.status(400).json({ 
        success: false, 
        message: 'Текст сообщения обязателен',
        errors: ['missing content']
      });
    }
    
    const stmt = db.prepare('INSERT INTO proposal_messages (proposal_id, sender_id, content) VALUES (?, ?, ?)');
    const result = stmt.run(proposal_id, user_id, content);
    
    res.json({ 
      success: true, 
      message_id: result.lastInsertRowid,
      message: 'Сообщение отправлено'
    });
  } catch (error) {
    console.error('Ошибка отправки сообщения в предложение:', error.message);
    res.status(500).json({ success: false, message: 'Ошибка отправки сообщения' });
  }
});

// API для удаления бизнес-предложения
app.delete('/api/proposals/:proposal_id', (req, res) => {
  const user_id = req.cookies.user_id;
  const proposal_id = req.params.proposal_id;
  
  if (!user_id) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  
  try {
    // Проверяем право на удаление
    const proposalCheck = db.prepare('SELECT id FROM business_proposals WHERE id = ? AND user_id = ?').get(proposal_id, user_id);
    
    if (!proposalCheck) {
      return res.status(404).json({ success: false, message: 'Предложение не найдено или нет доступа' });
    }
    
    const stmt = db.prepare('DELETE FROM business_proposals WHERE id = ? AND user_id = ?');
    const result = stmt.run(proposal_id, user_id);
    
    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: 'Предложение уже удалено' });
    }
    
    // Удаляем связанные сообщения
    db.prepare('DELETE FROM proposal_messages WHERE proposal_id = ?').run(proposal_id);
    
    res.json({ success: true, message: 'Предложение удалено' });
  } catch (error) {
    console.error('Ошибка удаления предложения:', error.message);
    res.status(500).json({ success: false, message: 'Ошибка удаления предложения' });
  }
});

// Запуск сервера
const PORT = process.env.PORT || 8000;
server.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});

module.exports = { app, server, wss };