// Ölçüm sonuçlarını birleştirir ve özetler:
//   node tools/n8n-gen/eval/report.mjs parca1.json parca2.json …   → results.json yazar, tabloyu basar
//   node tools/n8n-gen/eval/report.mjs                             → kayıtlı results.json'dan tabloyu basar
// faulty.json: kod denetiminden geçtiği hâlde hatalı olan sorular (her soru notuyla karşılaştırılarak okundu).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('results.json', import.meta.url));
const faultyFile = fileURLToPath(new URL('faulty.json', import.meta.url));
const parts = process.argv.slice(2);
if (parts.length) {
  const all = parts.flatMap((p) => JSON.parse(fs.readFileSync(p, 'utf8')));
  fs.writeFileSync(file, JSON.stringify(all, null, 1) + '\n');
  fs.rmSync(faultyFile, { force: true }); // eski sorulara aitti
}
const records = JSON.parse(fs.readFileSync(file, 'utf8'));
const faulty = fs.existsSync(faultyFile) ? JSON.parse(fs.readFileSync(faultyFile, 'utf8')) : null;

const models = [...new Set(records.map((r) => r.model))].sort();
const pick = (model) => records.filter((r) => r.model === model);
const tests = (model) => pick(model).filter((r) => r.task === 'test');
const own = (model) => tests(model).flatMap((r) => r.attempts.slice(0, 2)); // 3. deneme yedek modelindir
const row = (label, f) => console.log(`| ${label} | ${models.map(f).join(' | ')} |`);

console.log(`| | ${models.map((m) => `\`${m}\``).join(' | ')} |\n|---|${models.map(() => '---|').join('')}`);
row('İlk denemede denetimden geçen', (m) => `${pick(m).filter((r) => r.attempts[0].valid).length} / ${pick(m).length}`);
row('En çok 3 denemede geçen', (m) => `${pick(m).filter((r) => r.attempts.some((a) => a.valid)).length} / ${pick(m).length}`);
row('Denetimin elediği tek tek sorular', (m) => `${own(m).reduce((s, a) => s + a.rejected.length, 0)} / ${own(m).reduce((s, a) => s + a.examined, 0)}`);
if (faulty) {
  const total = (m, item) => tests(m).filter((r) => !item || r.item === item).reduce((s, r) => s + r.output.length, 0);
  const good = (m, item) => total(m, item) - faulty.filter((f) => f.model === m && (!item || f.item === item)).length;
  row('Geçen sorulardan gerçekten doğru olan', (m) => `**${good(m)} / ${total(m)}**`);
  console.log(`\n| Not | ${models.map((m) => `\`${m}\``).join(' | ')} |\n|---|${models.map(() => '---|').join('')}`);
  for (const item of new Set(records.filter((r) => r.task === 'test').map((r) => r.item))) row(item, (m) => `${good(m, item)} / ${total(m, item)}`);
  console.log('\nHatalı soruların türü:');
  for (const problem of new Set(faulty.map((f) => f.problem))) {
    console.log(`- ${problem}: ${models.map((m) => `${m} ${faulty.filter((f) => f.model === m && f.problem === problem).length}`).join(', ')}`);
  }
}
