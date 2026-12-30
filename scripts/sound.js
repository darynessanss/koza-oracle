// Один текст, той самий голос, чотири варіанти звучання: npm run sound
import '../server/env.js';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { VOICES } from '../server/store.js';
import { speak } from '../server/voice.js';

const TEXT = 'Радше так, але спершу перевір, хто насправді тримає ключ. Попереду незручна розмова о дев\'ятій вечора. Випробуванням стане двадцять сьома пропозиція. Гарний замок, чудовий краєвид. Шкода, що двері весь цей час були відчинені.';
const MARKED = 'Ра́дше так, але спе́ршу переві́р, хто наспра́вді трима́є ключ. Попе́реду незру́чна розмо́ва о дев\'я́тій ве́чора. Випробува́нням ста́не два́дцять сьо́ма пропози́ція. Га́рний за́мок, чудо́вий краєви́д. Шко́да, що две́рі весь цей час були́ відчи́нені.';
const LIST = [
  ['1-v4', 'eleven_v4', TEXT, { use: 'eleven_v4', stability: '' }],
  ['2-rivnishe', 'eleven_v4, найрівніше', TEXT, { use: 'eleven_v4', stability: 1 }],
  ['3-multilingual-v2', 'eleven_multilingual_v2', TEXT, { use: 'eleven_multilingual_v2', stability: '' }],
  ['4-naholosy', 'eleven_multilingual_v2 з позначеними наголосами', MARKED, { use: 'eleven_multilingual_v2', stability: '' }],
];
console.log(`Озвучую 4 варіанти, приблизно ${LIST.reduce((n, l) => n + l[2].length, 0)} символів тарифу.`);
let ok = 0;
for (const [name, about, text, opt] of LIST) {
  try {
    writeFileSync(`${VOICES}/sound-${name}.mp3`, await speak(text, { ...opt, limit: 90_000 }));
    console.log(`  готово ${name}: ${about}`); ok++;
  } catch (e) { console.error(`  ${name}: ${e.code || e.message}`); }
}
if (ok && process.platform === 'darwin') spawnSync('open', [VOICES]);
process.exit(ok ? 0 : 1);
