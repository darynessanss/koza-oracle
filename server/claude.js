import Anthropic from '@anthropic-ai/sdk';
import { buildPrompt } from './persona.js';

const LIMIT = 25_000; // межа на все разом із повтором: гість не чекає довше
export const MODEL = () => process.env.CLAUDE_MODEL || 'claude-sonnet-5-6';

// card - об'єкт із DECK. Кидає помилку з коротким кодом у message.
export async function askOracle(question, card, training, signal) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('no_key');
  const { system, user } = buildPrompt(question, card, training);
  const limit = AbortSignal.timeout(LIMIT);
  let res;
  try {
    // max_tokens містить і думання, тому запас великий; довжину відповіді тримає промпт
    res = await new Anthropic({ timeout: LIMIT, maxRetries: 1 }).messages.create({
      model: MODEL(),
      max_tokens: 4000,
      output_config: { effort: process.env.CLAUDE_EFFORT || 'low' },
      system,
      messages: [{ role: 'user', content: user }],
    }, { signal: AbortSignal.any([limit, signal]) });
  } catch (e) {
    if (limit.aborted || e instanceof Anthropic.APIConnectionTimeoutError) throw new Error('timeout');
    if (e instanceof Anthropic.APIConnectionError) throw new Error('network');
    throw new Error(e?.status ? 'http_' + e.status : 'error');
  }
  const text = res.content.filter(b => b.type === 'text').map(b => b.text).join(' ')
    .replace(/[*_#`«»"]/g, '').replace(/\s+/g, ' ').trim();
  // обірваний на пів слові текст теж не озвучуємо
  if (!text || res.stop_reason !== 'end_turn') throw new Error('empty_' + res.stop_reason);
  return text;
}
