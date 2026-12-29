// Ölçüm sonuçlarını birleştirir ve özetler:
//   node tools/n8n-gen/eval/report.mjs parca1.json parca2.json …   → results.json yazar, tabloyu basar
//   node tools/n8n-gen/eval/report.mjs                             → kayıtlı results.json'dan tabloyu basar
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('results.json', import.meta.url));
const parts = process.argv.slice(2);
if (parts.length) {
  const all = parts.flatMap((p) => JSON.parse(fs.readFileSync(p, 'utf8')));
  fs.writeFileSync(file, JSON.stringify(all, null, 1) + '\n');
}
const records = JSON.parse(fs.readFileSync(file, 'utf8'));

export function summarize(rows) {
  const first = rows.filter((r) => r.attempts[0]?.valid).length;
  const done = rows.filter((r) => r.attempts.some((a) => a.valid)).length;
  const own = rows.flatMap((r) => r.attempts.slice(0, 2)); // 3. deneme yedek modelindir
  return {
    n: rows.length, first, done,
    examined: own.reduce((s, a) => s + (a.examined || 0), 0),
    rejected: own.reduce((s, a) => s + (a.rejected?.length || 0), 0),
  };
}

const models = [...new Set(records.map((r) => r.model))].sort();
console.log('| İş | Model | İlk denemede geçen | En çok 3 denemede geçen | Elenen soru |');
console.log('|---|---|---|---|---|');
for (const task of ['özet', 'test', 'sohbet']) {
  for (const model of models) {
    const s = summarize(records.filter((r) => r.task === task && r.model === model));
    console.log(`| ${task} | \`${model}\` | ${s.first} / ${s.n} | ${s.done} / ${s.n} | ${task === 'test' ? `${s.rejected} / ${s.examined}` : ''} |`);
  }
}
console.log('\nReddedilme nedenleri:');
const reasons = {};
for (const r of records) {
  for (const a of r.attempts) {
    const list = a.rejected?.length ? a.rejected.map((x) => x.replace(/^\d+\. soru: /, '')) : a.problem ? [a.problem] : [];
    for (const why of list) (reasons[`${r.task}, ${a.model}, ${why}`] ??= 0, reasons[`${r.task}, ${a.model}, ${why}`]++);
  }
}
for (const [why, n] of Object.entries(reasons).sort((a, b) => b[1] - a[1])) console.log(`- ${why}: ${n}`);
