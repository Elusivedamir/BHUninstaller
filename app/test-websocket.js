const WebSocket = require('ws');
const http = require('http');

// Тест WebSocket подключения
console.log('Тест WebSocket подключения...');

const ws = new WebSocket('ws://localhost:3000');

ws.on('open', function open() {
    console.log('WebSocket соединение установлено');
    
    // Отправляем тестовое сообщение
    ws.send(JSON.stringify({
        type: 'send_message',
        chat_id: 1,
        content: 'Тестовое сообщение для проверки WebSocket'
    }));
});

ws.on('message', function incoming(data) {
    console.log('Получено сообщение:', data.toString());
});

ws.on('close', function close() {
    console.log('WebSocket соединение закрыто');
});

ws.on('error', function error(err) {
    console.error('Ошибка WebSocket:', err);
});