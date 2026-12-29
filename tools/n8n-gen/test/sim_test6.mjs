// Sohbette otomatik model seçimi (sözcük sınırı, aralıklar) ve kod bloklarının korunması
import { api, ollama } from './sim.mjs';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('GEÇTİ', m); } else { fail++; console.log('KALDI', m); } };
const T = api('auth/register', { name: 'm', email: `m${Date.now()}@ornek.com`, password: 'gizli123' }).json.data.token;
const ask = (message, reply = 'Bu, Türkçe bir örnek yanıttır.') => {
  ollama.replies.push(reply);
  return api('chat/send', { message }, T).json.data.reply;
};

console.log('--- Türkçe anlatım modeli');
for (const m of ['Standart dil nedir?', 'Bana haftalık çalışma programı hazırla', 'Tekrar için 5-10 dakika yeterli mi?',
  '2026-2027 döneminde hangi derslere öncelik vermeliyim?', 'COVID-19 nedir?', '7-A sınıfının notları nerede?',
  '24/7 ders çalışmak zararlı mı?', '18+ yaş sınırı ne demek?']) {
  ok(ask(m).model === 'gemma3:4b', m);
}
console.log('--- Akıl yürütme modeli');
for (const m of ['12-5 kaç eder?', '12/4 kaçtır?', 'f(x) = x^2 türevi nedir?', '2x + 3 = 7 ise x nedir?', 'x+3 ne zaman 10 olur?',
  'Kodlama öğrenmek istiyorum', 'Python listesi nedir?', 'MySQL ile nasıl başlarım?', 'Nesne yönelimli programlama nedir?',
  'İntegralin tanımı nedir?']) {
  ok(ask(m).model === 'qwen2.5:7b', m);
}
console.log('--- nottan test: formüllü not akıl yürütme modeline gider');
const course = api('courses/create', { name: 'Fizik' }, T).json.data.course.id;
const quizModel = (content) => {
  const note = api('notes/create', { course_id: course, title: 'Not', content }, T).json.data.note.id;
  api('quizzes/generate', { note_id: note }, T);
  return ollama.requests.at(-1).body.model;
};
ok(quizModel(`Ohm yasası V = I·R biçimindedir. Güç P = V·I ile bulunur. ${'Seri dirençlerden aynı akım geçer. '.repeat(20)}`) === 'qwen2.5:7b',
  'uzun notta iki formül yeterli');
ok(quizModel('Tanzimat Fermanı 1839 yılında ilan edildi. Birinci Meşrutiyet 1876 yılında başladı.') === 'gemma3:4b', 'sözel not');
console.log('--- kod blokları');
const code = 'Örnek:\n\n```python\ndef f(xs):\n    for x in xs:\n        print(x, "\\n")\n```\nBitti.';
ok(ask('Python döngü örneği ver', code).content === code, 'girinti ve \\n korunur');
const inline = 'Satır sonu için `"\\n"`, boşluk için `a  b` yaz. Limit: \\frac{1}{2}  olur.';
ok(ask('Satır sonu nasıl yazılır?', inline).content === 'Satır sonu için `"\\n"`, boşluk için `a  b` yaz. Limit: (1)/(2) olur.',
  'satır içi kod korunur, dışındaki LaTeX çevrilir');
const mixed = '```js\nif (a) {\n    b();\n}\n```\nBurada 框架 kelimesi yanlışlıkla yazılmış, geri kalan açıklama ise tamamen Türkçe ve yeterince uzun.';
ok(ask('Koşul örneği ver', mixed).content.includes('{\n    b();\n}'), 'yabancı karakter silinirken girinti korunur');
ok(!/[一-鿿]/.test(ask('Koşul örneği ver', mixed).content), 'yabancı karakter silindi');
ok(ask('Döngü örneği', 'Kapanmamış blok:\n```\n    a  b').content.endsWith('    a  b'), 'kapanmamış kod bloğu da korunur');

console.log(`\nSONUÇ: ${pass} geçti, ${fail} kaldı`);
process.exit(fail ? 1 : 0);
