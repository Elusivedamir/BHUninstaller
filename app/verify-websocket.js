// Простая проверка наличия WebSocket сервера
const net = require('net');

console.log('Проверка WebSocket сервера на порту 3000...');

const client = new net.Socket();

client.on('connect', function() {
    console.log('✓ WebSocket сервер доступен на порту 3000');
    client.destroy();
});

client.on('error', function(err) {
    console.log('✗ WebSocket сервер не доступен:', err.message);
});

client.connect(3000, 'localhost');