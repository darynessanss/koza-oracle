import { randomUUID } from 'node:crypto';
import { DECK } from './deck.js';
import { askOracle, MODEL } from './claude.js';
import { spareAnswer } from './spare.js';
import { addAnswer, lessons } from './store.js';

let busy = false;

export async function oracle(req, res) {
  const { question, card } = req.body ?? {};
  const q = typeof question === 'string' ? question.trim() : '';
  if (!q || q.length > 300) return res.status(400).json({ error: 'bad_question' });
  if (!Number.isInteger(card) || !DECK[card]) return res.status(400).json({ error: 'bad_card' });
  if (busy) return res.status(409).json({ error: 'busy' });

  busy = true;
  const gone = new AbortController(); // сторінку перезавантажили: не тримаємо чергу
  res.on('close', () => gone.abort());
  try {
    const c = DECK[card], t0 = Date.now();
    const r = { id: randomUUID(), time: new Date().toISOString(), question: q, card, cardName: c.n };
    try {
      r.answer = await askOracle(q, c, lessons(), gone.signal);
      r.source = 'live';
    } catch (e) {
      if (gone.signal.aborted) return;
      r.answer = spareAnswer(q, c);
      r.source = 'spare';
      r.why = e.message;
      console.warn('Запасна відповідь, причина:', e.message);
    }
    Object.assign(r, { model: MODEL(), ms: { claude: Date.now() - t0, tts: 0 }, mark: '', note: '' });
    addAnswer(r);
    res.json({ id: r.id, audioUrl: null, source: r.source }); // audioUrl з'явиться на етапі 3
  } finally {
    busy = false;
  }
}
