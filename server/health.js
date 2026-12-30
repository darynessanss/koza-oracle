// Чи відповідають Claude й ElevenLabs. Повертає 'ok' або короткий код помилки, ключів ніколи.
import Anthropic from '@anthropic-ai/sdk';

const TIMEOUT = 6000;

// Запит моделі безкоштовний: перевіряє і ключ, і те, що модель доступна.
async function claude() {
  if (!process.env.ANTHROPIC_API_KEY) return 'no_key';
  try {
    const client = new Anthropic({ timeout: TIMEOUT, maxRetries: 0 });
    await client.models.retrieve(process.env.CLAUDE_MODEL || 'claude-sonnet-5-6');
    return 'ok';
  } catch (e) {
    if (e instanceof Anthropic.APIConnectionTimeoutError) return 'timeout';
    return e?.status ? 'http_' + e.status : 'network';
  }
}

// Список моделей не витрачає символів тарифу.
async function elevenlabs() {
  if (!process.env.ELEVENLABS_API_KEY) return 'no_key';
  if (!process.env.ELEVENLABS_VOICE_ID) return 'no_voice';
  try {
    const r = await fetch('https://api.elevenlabs.io/v1/models', {
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!r.ok) return 'http_' + r.status;
    const id = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
    return (await r.json()).some(m => m.model_id === id && m.can_do_text_to_speech !== false) ? 'ok' : 'no_model';
  } catch (e) {
    return e?.name === 'TimeoutError' ? 'timeout' : 'network';
  }
}

export async function health() {
  const [c, e] = await Promise.all([claude(), elevenlabs()]);
  return { claude: c, elevenlabs: e };
}
