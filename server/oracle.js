import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { DECK } from './deck.js';
import { askOracle, MODEL } from './claude.js';
import { spareAnswer } from './spare.js';
import { addAnswer, lessons, VOICES } from './store.js';
import { speak } from './voice.js';

const TOTAL = 35_000; // довше за це гість не чекає: текст і голос разом

let busy = false;

// Питання після перевірки або '' - спільне для /api/oracle і /api/mood
export const cleanQuestion = q => typeof q === 'string' && q.trim().length <= 300 ? q.trim() : '';

export async function oracle(req, res) {
  const { question, card, silent } = req.body ?? {}; // silent: лише текст, для npm run check
  const q = cleanQuestion(question);
  if (!q) return res.status(400).json({ error: 'bad_question' });
  if (!Number.isInteger(card) || !DECK[card]) return res.status(400).json({ error: 'bad_card' });
  if (busy) return res.status(409).json({ error: 'busy' });

  busy = true;
  const gone = new AbortController(); // сторінку перезавантажили: не тримаємо чергу
  res.on('close', () => gone.abort());
  try {
    const c = DECK[card], t0 = Date.now(), ms = { claude: 0, tts: 0 };
    const r = { id: randomUUID(), time: new Date().toISOString(), question: q, card, cardName: c.n };
    let audioUrl = null;
    try {
      r.answer = await askOracle(q, c, lessons(), gone.signal);
      r.source = 'live';
      ms.claude = Date.now() - t0;
      if (silent !== true) {
        const mp3 = await speak(r.answer, { limit: Math.min(25_000, TOTAL - ms.claude), signal: gone.signal });
        ms.tts = Date.now() - t0 - ms.claude;
        writeFileSync(`${VOICES}/${r.id}.mp3`, mp3);
        audioUrl = `/audio/${r.id}.mp3`;
      }
    } catch (e) {
      if (gone.signal.aborted) return;
      if (r.answer) r.unsaid = r.answer; // Claude відповів, але голосу немає: текст лишається для тренування
      const s = spareAnswer(q);
      r.answer = s.text;
      audioUrl = s.audioUrl;
      r.source = 'spare';
      r.why = e.code || e.message;
      console.warn('Запасна відповідь, причина:', r.why);
      if (!audioUrl) console.warn('Запасних записів немає: запусти npm run spare');
    }
    Object.assign(r, { model: MODEL(), ms, mark: '', note: '' });
    addAnswer(r);
    res.json({ id: r.id, audioUrl, source: r.source });
  } finally {
    busy = false;
  }
}
