// Cevap anahtarını görmeden soruyu çözen ikinci bir istek, hatalı soruları yakalıyor mu?
// results.json'daki 200 soruyu çözdürür. Kararlar (faulty.json) modele verilmez.
//   node tools/n8n-gen/eval/solve.mjs <model> <biçim> <çıktı.json> [ollama adresi]
import fs from 'node:fs';
import { notes } from './inputs.mjs';

const letters = ['A', 'B', 'C', 'D'];
const one = { type: 'string', enum: letters };
const many = { type: 'array', items: one, maxItems: 4 };
export const formats = {
  tek: {
    ask: 'Soruyu ders notuna göre çöz. "answer" alanına doğru seçeneğin harfini yaz.',
    schema: { type: 'object', properties: { answer: one }, required: ['answer'] },
    read: (j) => [j.answer],
  },
  hepsi: {
    ask: 'Her seçeneği ders notuna göre ayrı ayrı değerlendir. "correct" alanına sorunun doğru cevabı olabilecek BÜTÜN seçeneklerin harflerini yaz. Hiçbiri doğru değilse boş liste ver.',
    schema: { type: 'object', properties: { correct: many }, required: ['correct'] },
    read: (j) => j.correct,
  },
  gerekce: {
    ask: 'Önce "reason" alanında soruyu ders notuna göre en çok iki cümleyle çöz. Sonra "correct" alanına sorunun doğru cevabı olabilecek BÜTÜN seçeneklerin harflerini yaz. Hiçbiri doğru değilse boş liste ver.',
    schema: { type: 'object', properties: { reason: { type: 'string', maxLength: 400 }, correct: many }, required: ['reason', 'correct'] },
    read: (j) => j.correct,
  },
};

const [model, format, target, url = 'http://127.0.0.1:11434'] = process.argv.slice(2);
const f = formats[format];
if (!f || !target) throw new Error('kullanım: node solve.mjs <model> <tek|hepsi|gerekce> <çıktı.json> [ollama adresi]');
const records = JSON.parse(fs.readFileSync(new URL('results.json', import.meta.url), 'utf8')).filter((r) => r.task === 'test');
const seen = {};
for (const r of records) r.run = seen[r.model + r.item] = (seen[r.model + r.item] || 0) + 1;

const out = [];
for (const [title, content] of notes) {
  for (const r of records.filter((x) => x.item === title)) {
    for (const [i, q] of r.output.entries()) {
      const body = {
        model, stream: false, format: f.schema, options: { temperature: 0, num_ctx: 8192, num_predict: 400, seed: 1 },
        messages: [
          { role: 'system', content: `Sen dikkatli bir sınav denetçisisin. ${f.ask}` },
          { role: 'user', content: `Ders notu:\n${content}\n\nSoru: ${q.question}\n${q.options.map((o, k) => `${letters[k]}) ${o}`).join('\n')}` },
        ],
      };
      const start = Date.now();
      let found = null, reason;
      const reply = await (await fetch(`${url}/api/chat`, { method: 'POST', body: JSON.stringify(body) })).json();
      try { const j = JSON.parse(reply.message.content); found = [...new Set(f.read(j))].sort(); reason = j.reason; } catch { /* boş kalır */ }
      out.push({ solver: model, format, model: r.model, item: title, run: r.run, no: i + 1, key: letters[q.correct_index], found, reason,
        seconds: Math.round((Date.now() - start) / 100) / 10 });
      const last = out.at(-1);
      console.log(`${title} ${r.model} ${r.run}.${i + 1}: anahtar ${last.key}, çözüm ${found} (${last.seconds} sn)`);
    }
    fs.writeFileSync(target, JSON.stringify(out) + '\n');
  }
}
