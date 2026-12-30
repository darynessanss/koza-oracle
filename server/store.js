// Локальні записи. answers.jsonl лише доповнюється; оцінки, зауваження й побажання живуть у training.json.
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mood } from './spare.js';

const DIR = process.env.KOZA_DATA || fileURLToPath(new URL('../data', import.meta.url));
const ANSWERS = DIR + '/answers.jsonl', TRAINING = DIR + '/training.json';
export const VOICES = DIR + '/audio';
mkdirSync(VOICES, { recursive: true });

const answers = []; // від старих до нових
if (existsSync(ANSWERS)) {
  const raw = readFileSync(ANSWERS, 'utf8');
  for (const line of raw.split('\n')) {
    if (line.trim()) try { answers.push(JSON.parse(line)); } catch { console.warn('Пропускаю пошкоджений рядок в answers.jsonl'); }
  }
  if (raw && !raw.endsWith('\n')) appendFileSync(ANSWERS, '\n'); // ноутбук вимкнувся посеред запису
}

let training = { wish: '', marks: {} };
if (existsSync(TRAINING)) {
  try { training = { ...training, ...JSON.parse(readFileSync(TRAINING, 'utf8')) }; }
  catch { renameSync(TRAINING, `${TRAINING}.broken-${Date.now()}`); console.warn('training.json пошкоджений, відкладаю його й починаю новий'); }
}
function saveTraining() { // через тимчасовий файл, щоб збій не залишив половину
  writeFileSync(TRAINING + '.tmp', JSON.stringify(training, null, 1));
  renameSync(TRAINING + '.tmp', TRAINING);
}

const withMark = r => ({ ...r, ...training.marks[r.id] });

export function addAnswer(r) {
  answers.push(r);
  try { appendFileSync(ANSWERS, JSON.stringify(r) + '\n'); }
  catch (e) { console.error('Не вдалося записати відповідь:', e.code); } // гість від цього не страждає
}
export const getTraining = () => ({ wish: training.wish, answers: answers.map(withMark).reverse() });
export function setWish(wish) { training.wish = wish; saveTraining(); }
export function setMark(id, patch) {
  const r = answers.find(a => a.id === id);
  if (!r) return null;
  const { mark, note } = withMark(r);
  training.marks[id] = { mark, note, ...patch };
  saveTraining();
  return withMark(r);
}
// Те, що додається до промпту: формат чекає buildPrompt, де card - назва карти.
const RECENT = 12; // стільки останніх відповідей Коза пам'ятає, щоб не повторювати жартів
export function lessons() {
  const { wish, answers: all } = getTraining();
  return {
    wish: wish.trim(),
    // теплі відповіді на важкі питання сюди не йдуть: це чужий біль, а не жарти
    recent: all.filter(r => r.source === 'live' && mood(r.question) === 'usual').slice(0, RECENT).map(r => r.answer),
    good: all.filter(r => r.mark === 'good' && r.source === 'live').slice(0, 3).map(r => ({ question: r.question, card: r.cardName, answer: r.answer })),
    bad: all.filter(r => r.mark === 'bad' && r.note.trim()).slice(0, 12).map(r => ({ note: r.note.trim() })),
  };
}
