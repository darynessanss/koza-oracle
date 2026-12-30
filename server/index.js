import './env.js';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { health } from './health.js';
import { cleanQuestion, oracle } from './oracle.js';
import { mood, readyLines } from './spare.js';
import { getTraining, learn, setMark, setWish, VOICES } from './store.js';

const HOST = '127.0.0.1'; // лише цей ноутбук, не 0.0.0.0
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.disable('x-powered-by');

// Чужий сайт, відкритий у браузері, не має дістатися відповідей гостей через підміну адреси
app.use((req, res, next) => ['localhost', '127.0.0.1'].includes(req.hostname) ? next() : res.status(403).end());
app.use('/api', express.json({ limit: '20kb' }));

app.get('/api/health', async (req, res) => {
  res.set('Cache-Control', 'no-store').json(await health());
});
app.post('/api/oracle', oracle);
app.get('/api/lines', (req, res) => res.set('Cache-Control', 'no-store').json(readyLines()));
// Чи можна жартувати, поки готується відповідь. Питання ніде не записуємо
app.post('/api/mood', (req, res) => {
  const q = cleanQuestion(req.body?.question);
  q ? res.json({ mood: mood(q) }) : res.status(400).json({ error: 'bad_question' });
});
app.get('/api/training', (req, res) => res.set('Cache-Control', 'no-store').json(getTraining()));
app.put('/api/training/wish', (req, res) => {
  const { wish } = req.body ?? {};
  if (typeof wish !== 'string' || wish.length > 4000) return res.status(400).json({ error: 'bad_wish' });
  setWish(wish);
  res.json({ wish });
});
app.post('/api/training/learn', (req, res) => res.json(learn()));
app.patch('/api/training/:id', (req, res) => {
  const { mark, note } = req.body ?? {}, patch = {};
  if (mark !== undefined) { if (!['', 'good', 'bad'].includes(mark)) return res.status(400).json({ error: 'bad_mark' }); patch.mark = mark; }
  if (note !== undefined) { if (typeof note !== 'string' || note.length > 1000) return res.status(400).json({ error: 'bad_note' }); patch.note = note; }
  const r = setMark(req.params.id, patch);
  r ? res.json(r) : res.status(404).json({ error: 'not_found' });
});
app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));
app.use('/audio', express.static(VOICES)); // відповіді; запасні записи лежать у public/audio
app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));

app.use((err, req, res, next) => { // без стека й подробиць у відповіді
  const status = err.status || 500;
  if (status >= 500) console.error('Помилка сервера:', err.message);
  res.status(status).json({ error: status >= 500 ? 'server' : 'bad_request' });
});

app.listen(PORT, HOST, err => {
  if (err) return fail(err);
  console.log(`Коза Оракул: http://localhost:${PORT}\nЗупинити: Ctrl+C`);
});

function fail(err) {
  console.error(err.code === 'EADDRINUSE'
    ? `Порт ${PORT} зайнятий: мабуть, Коза вже запущена в іншому вікні. Закрий його або зміни PORT у .env.`
    : `Сервер не запустився: ${err.message}`);
  process.exit(1);
}
