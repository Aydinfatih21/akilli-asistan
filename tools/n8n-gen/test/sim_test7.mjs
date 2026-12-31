// Sohbette notlardan ilgili bölümün bulunması.
import { api, db } from './sim.mjs';
import { notes } from '../eval/inputs.mjs';
import { noteQuestions } from '../eval/note_questions.mjs';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('GEÇTİ', m); } else { fail++; console.log('KALDI', m); } };
const tok = api('auth/register', { name: 'N', email: 'n@ornek.com', password: 'gizli123' }).json.data.token;
const newCourse = (name) => api('courses/create', { name }, tok).json.data.course.id;
const add = (course_id, title, content) => api('notes/create', { course_id, title, content }, tok).json.data.note.id;
const ask = (body) => { const r = api('chat/send', body, tok); return { ...r.json.data, system: r.runs['Soru: hazırla'][0][0][0].json.messages[0].content }; };

// 1) Kısa notlar bütünüyle gider, özet varsa bile
const small = newCourse('Kısa');
const id = add(small, 'Kısa not', 'Dart dili 2011 yılında tanıtıldı. Flutter bu dili kullanır.');
db.notes.find((n) => n.id === id).summary = { short: 'Dart hakkında.', key_points: ['Flutter Dart kullanır.'] };
ok(ask({ course_id: small, message: 'Dart ne zaman çıktı?' }).system.includes('2011 yılında'), 'kısa not özetiyle değil, tam metniyle gider');
ok(!/<notlar>/.test(ask({ message: 'Merhaba, nasılsın?' }).system), 'derssiz sohbete not eklenmez');

// 2) Çok not: yalnızca ilgili bölümler
const big = newCourse('Büyük');
for (const [title, content] of notes) add(big, title, content);
for (let i = 0; i < 20; i++) add(big, `Ek not ${i}`, `Bu ek metin ${i} numaralı hazırlık listesidir. ${'Defter, kalem ve silgi çantaya konur. '.repeat(20)}`);
const missing = noteQuestions.filter(([, question, passage]) => !ask({ course_id: big, message: question }).system.includes(passage));
ok(missing.length === 0, `30 ayrıntı sorusunda cevabın geçtiği bölüm bulundu ${missing.map((q) => q[1]).join(' | ')}`);
const tanzimat = ask({ course_id: big, message: 'Tanzimat Fermanını kim okudu?' });
ok(!/ek metin/.test(tanzimat.system) && /Bütün notlar: .*Fotosentez/.test(tanzimat.system), 'ilgisiz notun metni gitmez, adı gider');
ok(tanzimat.system.length < 7500, `bağlam sınırlı kalır (${tanzimat.system.length} karakter)`);
ok(ask({ course_id: big, message: 'ISLAHAT FERMANI KIMLERIN HAKLARINI ARTIRDI' }).system.includes('gayrimüslimlerin haklarını'), 'büyük harf ve eksik Türkçe harf aramayı bozmaz');

// 3) Devam sorusu önceki soruyla aranır; genel soruya özet gider
const next = ask({ conversation_id: tanzimat.conversation_id ?? tanzimat.conversation?.id, message: 'Peki hangi yıl?' });
ok(next.system.includes("3 Kasım 1839'da"), 'kısa devam sorusunda önceki sorunun konusu bulunur');
const overview = ask({ course_id: big, message: 'Notlarımdaki ana konular neler?' }).system;
ok(notes.every(([title]) => overview.includes(`### ${title}`)), 'genel soruda bütün notlar kısaca anlatılır');

// 4) Tek uzun not: bölümlere ayrılır, sınır aşılmaz
const long = newCourse('Uzun');
const filler = Array.from({ length: 60 }, (_, i) => `Paragraf ${i}: Genel açıklamalar burada sürer ve ayrıntı vermez, yalnızca yer doldurur. ${'Devam cümlesi gelir. '.repeat(6)}`);
filler.splice(45, 0, 'Güneş panelinin verimi laboratuvarda yüzde 22 ölçüldü.');
add(long, 'Uzun not', filler.join('\n\n').slice(0, 15000));
ok(ask({ course_id: long, message: 'Panelin verimi ne kadar ölçüldü?' }).system.includes('yüzde 22 ölçüldü'), 'uzun notun sonundaki bilgi bulunur');
const block = newCourse('Tek paragraf');
add(block, 'Satırsız', `${'Uzun bir cümle hiç bitmeden sürüp gider '.repeat(300)} ampermetre devreye seri bağlanır.`.slice(-14000));
ok(ask({ course_id: block, message: 'Ampermetre nasıl bağlanır?' }).system.includes('ampermetre devreye seri'), 'paragrafsız metin de aranabilir');

console.log(`${pass} geçti, ${fail} kaldı`);
process.exit(fail ? 1 : 0);
