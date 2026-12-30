import { createHash } from 'node:crypto';

const BASE = process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io'; // інша адреса лише для тестів
const model = () => process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';

// Повертає mp3. Кидає помилку з коротким кодом у message, ключа в ній немає.
export async function speak(text, { voice = process.env.ELEVENLABS_VOICE_ID, limit = 25_000, signal, use = model(), stability = process.env.ELEVENLABS_STABILITY } = {}) {
  if (!process.env.ELEVENLABS_API_KEY) throw new Error('tts_no_key');
  if (!voice) throw new Error('tts_no_voice');
  const body = { text, model_id: use };
  if (stability) body.voice_settings = { stability: Number(stability) }; // 0-1: більше - рівніше й передбачуваніше
  if (!use.includes('multilingual_v2')) body.language_code = 'uk';
  const stop = AbortSignal.timeout(limit);
  let r;
  try {
    r = await fetch(`${BASE}/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([stop, signal]) : stop,
    });
    if (r.ok) {
      const mp3 = Buffer.from(await r.arrayBuffer());
      if (mp3.length > 1000) return mp3;
    }
  } catch { throw new Error(stop.aborted ? 'tts_timeout' : 'tts_network'); }
  throw new Error(r.ok ? 'tts_empty' : 'tts_http_' + r.status);
}

// Відбиток запису: змінився текст, голос чи модель - запис застарів
export const stamp = text => createHash('sha1').update([text, process.env.ELEVENLABS_VOICE_ID, model()].join('|')).digest('hex');
