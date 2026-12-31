// Локальні записи. answers.jsonl лише доповнюється; оцінки, зауваження й побажання живуть у training.json.
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SAMPLES } from './samples.js';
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

const withMark = r => ({ ...r, ...training.marks[r.id], learned: training.base?.[r.id] ?? null }); // learned - що про неї вже є в базі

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
// ---------- база знань: знімок оцінок, який Коза читає перед кожною відповіддю. Оновлює кнопка в тренуванні ----------
// Запасні відповіді писала не Коза, тож учитися на них нічого; «Не те» без пояснення теж нічого не вчить
const lesson = r => r.source === 'live' && (r.mark === 'good' || r.mark === 'bad' && r.note.trim())
  ? { mark: r.mark, note: r.mark === 'bad' ? r.note.trim() : '' } : null;
const collect = () => Object.fromEntries(answers.map(withMark).map(r => [r.id, lesson(r)]).filter(([, l]) => l));
if (!training.base) training.base = collect(); // до появи кнопки оцінки діяли одразу: не губимо їх
export function learn() { training.base = collect(); saveTraining(); return getTraining(); }

// Те, що додається до промпту: формат чекає buildPrompt, де card - назва карти.
const RECENT = 40; // стільки останніх відповідей Коза пам'ятає, щоб не повторювати жартів
const FRESH = 3, OLDER = 5, NOTES = 20; // зразки: найновіші зі сторінки плюс випадкові з давніших і samples.js, щоб уся база працювала, а запит не розростався
export function lessons() {
  const { wish, answers: all } = getTraining(), of = m => all.filter(r => r.learned?.mark === m), good = of('good').map(r => ({ question: r.question, card: r.cardName, answer: r.answer }));
  const older = [...good.slice(FRESH), ...SAMPLES].map(r => [Math.random(), r]).sort((a, b) => a[0] - b[0]).slice(0, OLDER).map(x => x[1]);
  return {
    wish: wish.trim(),
    // теплі відповіді на важкі питання сюди не йдуть: це чужий біль, а не жарти
    recent: all.filter(r => r.source === 'live' && mood(r.question) === 'usual').slice(0, RECENT).map(r => r.answer),
    good: [...good.slice(0, FRESH), ...older],
    bad: of('bad').slice(0, NOTES).map(r => ({ question: r.question, answer: r.answer, note: r.learned.note })),
  };
}
