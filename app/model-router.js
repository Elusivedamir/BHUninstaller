const MODELS = {
    '9b': 'qwen9b-8k',
    // другие модели
}
const MODELS = {
    '9b': 'qwen9b-8k',
    // другие модели
}
// model-router.js — маршрутизация моделей по этапу из memory-bank/state.json
const http = require('http');
const fs = require('fs');
const path = require('path');

const STATE = path.join(__dirname, 'memory-bank', 'state.json');
const LOG = path.join(__dirname, 'model-router.log');

const MODELS = {
  '9b': 'qwen9b-8k',
  '30b': 'qwen3-coder:30b',
};

// Этапы, где нужен эксперт: всё остальное — на 9B
const STAGE_MODEL = { 3: '30b', 4: '30b' };

function currentModel() {
  try {
    const s = JSON.parse(fs.readFileSync(STATE, 'utf8'));
    return MODELS[STAGE_MODEL[s.stage] || '9b'];
  } catch {
    return MODELS['9b'];
  }
}

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', c => (body += c));
  req.on('end', () => {
    const model = currentModel();
    let payload = null;
    try { payload = JSON.parse(body); } catch {}
    const asked = payload && payload.model ? payload.model : '(none)';
    const ts = new Date().toISOString();
    // Лог: время, что просили, что подставили, на каком этапе
    fs.appendFileSync(LOG, `${ts} asked=${asked} -> using=${model} (stage=${(() => { try { return JSON.parse(fs.readFileSync(STATE,'utf8')).stage } catch { return '?' } })()})\n`);
    if (payload && payload.model) payload.model = model;
    const out = payload ? JSON.stringify(payload) : body;
    const proxy = http.request({
      hostname: 'localhost', port: 11434, path: req.url, method: req.method,
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(out) },
    }, r => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    });
    proxy.on('error', () => { res.writeHead(502); res.end('proxy error'); });
    proxy.end(out);
  });
});

server.listen(8000, () => console.log('Model router on :8000'));
