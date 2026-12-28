// Озвучує фрази-заповнювачі й запасні відповіді у public/audio. Уже готові не перезаписує.
import '../server/env.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { AUDIO, RECORDS } from '../server/spare.js';
import { speak, stamp } from '../server/voice.js';

mkdirSync(AUDIO, { recursive: true });
const LIST = AUDIO + '/list.json';
let list = {};
try { list = JSON.parse(readFileSync(LIST, 'utf8')); } catch { /* перший запуск */ }
const todo = RECORDS.filter(r => list[r.file] !== stamp(r.text) || !existsSync(`${AUDIO}/${r.file}`));
if (!todo.length) { console.log(`Усі ${RECORDS.length} записів готові.`); process.exit(0); }
console.log(`Озвучую ${todo.length} із ${RECORDS.length}, разом ${todo.reduce((n, r) => n + r.text.length, 0)} символів тарифу.`);
for (const r of todo) {
  try {
    writeFileSync(`${AUDIO}/${r.file}`, await speak(r.text, { limit: 90_000 }));
    list[r.file] = stamp(r.text);
    writeFileSync(LIST, JSON.stringify(list, null, 1));
    console.log('  готово', r.file);
  } catch (e) {
    console.error(`  ${r.file}: ${e.code || e.message}. Зупиняюся, готове збережено. Виправ і запусти ще раз.`);
    process.exit(1);
  }
}
console.log('Послухай їх: open public/audio');
