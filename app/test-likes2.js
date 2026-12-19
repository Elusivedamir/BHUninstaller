const WebSocket = require('ws');
const log = (...a) => console.log('[T]', ...a);

function connect(userId) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket('ws://localhost:3000', {
      headers: { Cookie: `user_id=${userId}` }
    });
    ws.on('open', () => resolve(ws));
    ws.on('error', e => reject(e));
    setTimeout(() => reject(new Error('Таймаут подключения')), 5000);
  });
}

function waitMessage(ws, type, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Не дождались ' + type)), timeoutMs);
    const handler = (data) => {
      let msg;
      try { msg = JSON.parse(data.toString()); } catch { return; }
      if (msg.type === type) { clearTimeout(timer); ws.off('message', handler); resolve(msg); }
    };
    ws.on('message', handler);
  });
}

(async () => {
  try {
    const ws1 = await connect(1);
    log('Клиент 1 подключен (user_id=1)');
    const ws2 = await connect(2);
    log('Клиент 2 подключен (user_id=2)');

    const pMsg2 = waitMessage(ws2, 'new_message');

    ws1.send(JSON.stringify({
      type: 'send_message',
      chat_id: 1,
      content: 'Тест реального времени ' + Date.now()
    }));
    log('Клиент 1 отправил сообщение');

    const msg = await pMsg2;
    log('Клиент 2 получил сообщение живьём:', (msg.message && msg.message.content) || JSON.stringify(msg).slice(0, 120));

    const messageId = msg.message ? msg.message.id : msg.message_id;
    if (!messageId) throw new Error('Нет message_id в new_message: ' + JSON.stringify(msg).slice(0, 200));

    const pLike1 = waitMessage(ws1, 'message_liked');

    ws2.send(JSON.stringify({ type: 'like_message', chat_id: 1, message_id: messageId }));
    log('Клиент 2 поставил лайк на сообщение', messageId);

    const liked = await pLike1;
    log('✅ Клиент 1 получил уведомление о лайке: message_id=' + liked.message_id + ', liker_id=' + (liked.liker_id ?? liked.user_id));

    ws1.close();
    ws2.close();
    console.log('ТЕСТ ПРОЙДЕН: реальное время и взаимность лайков работают');
    process.exit(0);
  } catch (e) {
    console.error('❌ ТЕСТ УПАЛ:', e.message);
    process.exit(1);
  }
})();
