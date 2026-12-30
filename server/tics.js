// Заїжджені звороти: якими словами Коза останнім часом надто часто починає речення і які пари слів повторює.
const FUNC = new Set('а і й та не на з із зі у в до бо зате але що як під за по для от так ні ти твій твоя твоє це'.split(' '));
const words = s => s.toLowerCase().match(/[\p{L}'’]+/gu) || [];

// answers: від найновішого. Повертає до 15 зворотів, що є щонайменше у двох з останніх десяти відповідей.
export function tics(answers, { last = 10, min = 2, max = 15 } = {}) {
  const count = new Map();
  for (const a of answers.slice(0, last)) {
    const seen = new Set();
    for (const part of a.split(/[.!?:]\s*/)) {
      const w = words(part);
      if (!w.length) continue;
      const start = FUNC.has(w[0]) ? w.slice(0, 2).join(' ') : w[0];
      if (start.length > 3) seen.add(start);
    }
    const w = words(a);
    for (let i = 0; i + 1 < w.length; i++) if (w[i].length > 3 && w[i + 1].length > 3) seen.add(w[i] + ' ' + w[i + 1]);
    for (const k of seen) count.set(k, (count.get(k) || 0) + 1);
  }
  return [...count].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1]).slice(0, max).map(([k]) => k);
}
