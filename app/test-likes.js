const WebSocket = require('ws');
const http = require('http');

console.log('Тест WebSocket взаимности лайков...');

// Создаем два WebSocket клиента для тестирования
const ws1 = new WebSocket('ws://localhost:3000');
const ws2 = new WebSocket('ws://localhost:3000');

let client1Connected = false;
let client2Connected = false;

// Обработчик для первого клиента
ws1.on('open', function open() {
    console.log('Клиент 1 подключен');
    client1Connected = true;
    
    // Отправляем тестовое сообщение
    ws1.send(JSON.stringify({
        type: 'send_message',
        chat_id: 1,
        content: 'Тестовое сообщение для проверки взаимности лайков'
    }));
});

ws1.on('message', function incoming(data) {
    const message = JSON.parse(data);
    console.log('Клиент 1 получил:', message.type);
    
    if (message.type === 'new_message') {
        console.log('Клиент 1 получил новое сообщение:', message.message.content);
    } else if (message.type === 'message_liked') {
        console.log('Клиент 1 получил уведомление о лайке:', message.message_id, 'от', message.liker_id);
    }
});

ws1.on('close', function close() {
    console.log('Клиент 1 отключен');
});

ws1.on('error', function error(err) {
    console.error('Ошибка клиента 1:', err);
});

// Обработчик для второго клиента
ws2.on('open', function open() {
    console.log('Клиент 2 подключен');
    client2Connected = true;
    
    // Ждем немного, чтобы первый клиент отправил сообщение
    setTimeout(() => {
        if (client1Connected && client2Connected) {
            console.log('Оба клиента подключены, отправляем лайк...');
            ws2.send(JSON.stringify({
                type: 'like_message',
                message_id: 1 // Это тестовый ID сообщения
            }));
        }
    }, 1000);
});

ws2.on('message', function incoming(data) {
    const message = JSON.parse(data);
    console.log('Клиент 2 получил:', message.type);
    
    if (message.type === 'new_message') {
        console.log('Клиент 2 получил новое сообщение:', message.message.content);
    } else if (message.type === 'message_liked') {
        console.log('Клиент 2 получил уведомление о лайке:', message.message_id, 'от', message.liker_id);
    }
});

ws2.on('close', function close() {
    console.log('Клиент 2 отключен');
});

ws2.on('error', function error(err) {
    console.error('Ошибка клиента 2:', err);
});