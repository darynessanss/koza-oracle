// Читає .env з кореня проєкту. Імпортувати першим: решта модулів бере налаштування з process.env.
// Заповнені рядки .env важливіші за змінні терміналу, щоб Коза всюди працювала однаково.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const file = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(file)) {
  for (const [k, v] of Object.entries(parseEnv(readFileSync(file, 'utf8')))) if (v) process.env[k] = v;
} else console.warn('Файлу .env немає. Скопіюй .env.example у .env і впиши ключі.');
