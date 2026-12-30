// Перевірка голосу ElevenLabs. Запуск: node scripts/tts-test.js
// Бере ключ, голос і модель з .env, зберігає data/tts-test.mp3 і програє його.
import '../server/env.js';
import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const { ELEVENLABS_API_KEY: key, ELEVENLABS_VOICE_ID: voice, ELEVENLABS_MODEL: model = 'eleven_multilingual_v2' } = process.env;
const stop = msg => { console.error('ПОМИЛКА: ' + msg); process.exit(1); };
if (!key) stop('у .env немає ELEVENLABS_API_KEY');
if (!voice) stop('у .env немає ELEVENLABS_VOICE_ID');

const body = { text: 'Привіт! Це перевірка озвучення.', model_id: model };
if (!model.includes('multilingual_v2')) body.language_code = 'uk';

console.log('Надсилаю текст в ElevenLabs...');
let r, mp3;
try {
  r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) stop(`ElevenLabs відповів ${r.status}\n${(await r.text()).replaceAll(key, '***').slice(0, 600)}`);
  mp3 = Buffer.from(await r.arrayBuffer());
} catch (e) {
  stop('немає звʼязку з ElevenLabs: ' + (e.cause?.code || e.name));
}

const file = fileURLToPath(new URL('../data/tts-test.mp3', import.meta.url));
writeFileSync(file, mp3);
console.log('ГОТОВО: data/tts-test.mp3');
if (process.platform === 'darwin') spawnSync('afplay', [file]);
