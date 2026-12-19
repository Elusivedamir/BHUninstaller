const WebSocket = require('ws');
const http = require('http');

console.log('Простой тест WebSocket взаимности лайков...');

// Подключаемся к серверу как первый пользователь (ID=1)
const ws1 = new WebSocket('ws://localhost:3000', {
    headers: {
        'Cookie': 'user_id=1'
    }
});

let messageSent = false;

ws1.on('open', function open() {
    console.log('Клиент 1 подключен (пользователь ID=1)');
    
    // Отправляем сообщение
    setTimeout(() => {
        ws1.send(JSON.stringify({
            type: 'send_message',
            chat_id: 1,
            content: 'Тестовое сообщение для проверки взаимности лайков'
        }));
        console.log('Сообщение отправлено');
        messageSent = true;
    }, 500);
});

ws1.on('message', function incoming(data) {
    const message = JSON.parse(data);
    console.log('Клиент 1 получил:', message.type);
    
    if (message.type === 'new_message') {
        console.log('Клиент 1 получил новое сообщение:', message.message.content);
        
        // После получения сообщения отправляем лайк
        setTimeout(() => {
            ws1.send(JSON.stringify({
                type: 'like_message',
                message_id: message.message.id
            }));
            console.log('Лайк отправлен');
        }, 500);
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

// Подключаемся ко второму пользователю (ID=2)
const ws2 = new WebSocket('ws://localhost:3000', {
    headers: {
        'Cookie': 'user_id=2'
    }
});

ws2.on('open', function open() {
    console.log('Клиент 2 подключен (пользователь ID=2)');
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