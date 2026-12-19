const http = require('http');

// Проверим, что cookie доступна для JavaScript (без HttpOnly)
console.log('Проверка работы авторизации в браузерном интерфейсе...');

// Сначала выполним регистрацию и вход
const loginData = JSON.stringify({
    phone: '79123456789',
    password: 'testpass'
});

const loginReq = http.request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/login',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(loginData)
    }
}, (res) => {
    console.log('Статус входа:', res.statusCode);
    
    let cookies = [];
    if (res.headers['set-cookie']) {
        cookies = res.headers['set-cookie'];
        console.log('Полученные cookie:', cookies);
        
        // Проверим, что нет HttpOnly флага
        const hasHttpOnly = cookies.some(cookie => cookie.includes('HttpOnly'));
        if (!hasHttpOnly) {
            console.log('✅ Успех: Флаг HttpOnly отсутствует');
        } else {
            console.log('❌ Ошибка: Флаг HttpOnly присутствует');
        }
        
        // Проверим срок жизни
        const cookieStr = cookies[0];
        const maxAgeMatch = cookieStr.match(/Max-Age=(\d+)/);
        if (maxAgeMatch && parseInt(maxAgeMatch[1]) >= 86400) {
            console.log('✅ Успех: Срок жизни cookie 24 часа (86400 секунд)');
        } else {
            console.log('❌ Ошибка: Неправильный срок жизни cookie');
        }
        
        // Теперь проверим, что мы можем получить user_id из cookie
        const userIdMatch = cookieStr.match(/user_id=(\d+)/);
        if (userIdMatch) {
            const userId = userIdMatch[1];
            console.log('✅ Успех: Получен user_id:', userId);
            
            // Проверим, что можно использовать этот user_id для доступа к чатам
            const chatsReq = http.request({
                hostname: 'localhost',
                port: 3000,
                path: '/api/chats',
                method: 'GET',
                headers: {
                    'Cookie': `user_id=${userId}`
                }
            }, (chatsRes) => {
                console.log('Статус получения чатов:', chatsRes.statusCode);
                
                if (chatsRes.statusCode === 200) {
                    console.log('✅ Успех: Авторизация работает корректно');
                    console.log('ТЕСТ ПРОЙДЕН');
                } else {
                    console.log('❌ Ошибка: Не удалось получить доступ к чатам');
                }
            });
            
            chatsReq.on('error', (e) => {
                console.error('Ошибка при получении чатов:', e.message);
            });
            
            chatsReq.end();
        } else {
            console.log('❌ Ошибка: user_id не найден в cookie');
        }
    } else {
        console.log('❌ Ошибка: Cookie не установлены');
    }
});

loginReq.on('error', (e) => {
    console.error('Ошибка при входе:', e.message);
});

loginReq.write(loginData);
loginReq.end();