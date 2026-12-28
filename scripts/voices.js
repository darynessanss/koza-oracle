// Одна відповідь кількома голосами: npm run voices -- id1 id2 id3
import '../server/env.js';
import { writeFileSync } from 'node:fs';
import { VOICES } from '../server/store.js';
import { speak } from '../server/voice.js';

// Коротка, щоб не палити тариф, але з наголосами, числами й паузами, на яких спотикаються голоси
const TEXT = 'Радше так, але спершу перевір, хто насправді зав\'язав тобі очі. Наступного року з\'явиться вихід: незручна розмова о дев\'ятій вечора. Відмовся від ролі людини, без якої тут усе розвалиться. Воно розвалиться хіба що до обіду. Випробуванням стане двадцять сьома пропозиція, схожа на попередні двадцять шість. Гарний замок, чудовий краєвид. Шкода, що двері весь цей час були відчинені.';

const ids = process.argv.slice(2);
if (!ids.length) { console.error('Додай voice_id через пробіл: npm run voices -- id1 id2 id3'); process.exit(1); }
console.log(`${ids.length} голосів по ${TEXT.length} символів тарифу.`);
let ok = 0;
for (const voice of ids) {
  try {
    writeFileSync(`${VOICES}/test-${voice.replace(/\W/g, '')}.mp3`, await speak(TEXT, { voice, limit: 90_000 }));
    console.log('  готово', voice); ok++;
  } catch (e) { console.error(`  ${voice}: ${e.code || e.message}`); }
}
if (ok) console.log('Послухай їх: open data/audio');
process.exit(ok ? 0 : 1);
