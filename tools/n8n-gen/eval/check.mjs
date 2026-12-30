// solved.json'daki çözümlerle "cevap anahtarı çözümle uyuşmuyorsa soruyu ele" kuralını sınar.
//   node tools/n8n-gen/eval/check.mjs
// Kural 1. çalıştırmanın 100 sorusunda seçildi (kalan sağlam eksi kalan hatalı en yüksek), 2. çalıştırmanın
// 100 sorusunda sınandı. Uygulama "qwen2.5:7b, gerekce" kuralını kullanır.
import fs from 'node:fs';

const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), 'utf8'));
const faulty = new Set(read('faulty.json').map((f) => [f.model, f.item, f.run, f.question].join('|')));
const questions = [];
const seen = {};
for (const r of read('results.json').filter((x) => x.task === 'test')) {
  const run = seen[r.model + r.item] = (seen[r.model + r.item] || 0) + 1;
  r.output.forEach((q, i) => questions.push({ id: [r.model, r.item, run, i + 1].join('|'), model: r.model, item: r.item, run,
    sound: !faulty.has([r.model, r.item, run, q.question].join('|')) }));
}
const agrees = {}; // çözen/biçim → uyuşan soruların kimlikleri
const seconds = {};
for (const s of read('solved.json')) {
  const name = `${s.solver} ${s.format}`;
  (agrees[name] ??= new Set());
  if (s.found?.length === 1 && s.found[0] === s.key) agrees[name].add([s.model, s.item, s.run, s.no].join('|'));
  (seconds[name] ??= []).push(s.seconds);
}
const formats = [...new Set(Object.keys(agrees).map((n) => n.split(' ')[1]))];
const other = { 'gemma3:4b': 'qwen2.5:7b', 'qwen2.5:7b': 'gemma3:4b' };
const rules = { 'eleme yok': () => true };
for (const f of formats) {
  for (const m of Object.keys(other)) rules[`${m}, ${f}`] = (q) => agrees[`${m} ${f}`].has(q.id);
  rules[`öteki model, ${f}`] = (q) => agrees[`${other[q.model]} ${f}`].has(q.id);
  rules[`iki model, ${f}`] = (q) => Object.keys(other).every((m) => agrees[`${m} ${f}`].has(q.id));
}
function measure(rule, filter = () => true) {
  const all = questions.filter(filter);
  const kept = all.filter(rules[rule]);
  return { kept: kept.length, sound: kept.filter((q) => q.sound).length };
}
const show = ({ kept, sound }) => `${sound} / ${kept} (%${Math.round((100 * sound) / kept)})`;
console.log('| Kural | 1. çalıştırma: sağlam / kalan | 2. çalıştırma: sağlam / kalan | Hepsi |\n|---|---|---|---|');
for (const rule of Object.keys(rules)) {
  console.log(`| ${rule} | ${show(measure(rule, (q) => q.run === 1))} | ${show(measure(rule, (q) => q.run === 2))} | ${show(measure(rule))} |`);
}
console.log('\nSoru başına ortalama süre (GitHub, ekran kartsız):');
for (const [name, s] of Object.entries(seconds)) console.log(`- ${name}: ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1)} sn`);

// Yeni adımla baştan üretilen testler: model nota göre seçildi, sorular ikinci çözümden geçti
const fresh = read('results_new_tests.json').flatMap((r) => r.output);
const wrong = read('faulty_new_tests.json');
const routed = questions.filter((q) => (q.model === 'qwen2.5:7b') === ['Türev kuralları', 'Ohm ve Kirchhoff yasaları', 'Koşullu olasılık ve Bayes teoremi'].includes(q.item));
console.log(`\nUygulamadaki model seçimiyle: önce ${routed.filter((q) => q.sound).length} / ${routed.length}, yeni adımla üretilen testlerde ${fresh.length - wrong.length} / ${fresh.length} sağlam.`);
