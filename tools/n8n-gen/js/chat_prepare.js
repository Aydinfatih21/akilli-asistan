// Sohbeti çözer (var olan / yeni), modele gidecek mesajları ve kaydedilecek belgeleri hazırlar.
const crypto = require('crypto');
const v = $('Soru: doğrula').first().json;
const conv = $('Soru: sohbet bul').first().json || {};
const course = $('Soru: ders bul').first().json || {};
const notes = $('Soru: notlar').all().map((i) => i.json).filter((d) => d && d.id);
const history = $('Soru: geçmiş').all().map((i) => i.json).filter((d) => d && d.id)
  .sort((a, b) => a.seq - b.seq);

const notFound = (message) => [{ json: { valid: false, response: { ok: false, error: { code: 'NOT_FOUND', message } } } }];
if (v.conversation_id && !conv.id) return notFound('Sohbet bulunamadı.');
if (!v.conversation_id && v.course_id && !course.id) return notFound('Ders bulunamadı.');

const isNew = !conv.id;
const courseId = isNew ? (course.id || null) : (conv.course_id || null);
const courseName = courseId && course.id === courseId ? course.name : null;

// Ders notları bağlamı. Kısa notlar olduğu gibi gider. Uzunsa soruyla ilgili bölümler BM25 ile seçilir;
// soru hiçbir bölümle eşleşmiyorsa (ör. "ana konular neler?") özetler gider.
// Ölçüm: docs/model-karsilastirma.md
const MAX_NOTES = 6000, MAX_PASSAGES = 4000, MAX_PASSAGE = 700;
const STOP = new Set(('ne nedir neler nelerdir nasil neden nicin kim kimin hangi hangisi kac kaci zaman var yok mi mu ile ve ya da de ki ' +
  'bir bu su o icin gibi olan olarak bana beni ben sen lutfen acikla aciklar anlat soyle ver yap misin musun not notum notlar notlari ' +
  'notlarim notlarimda notlarimdaki ders konu konular konulari ana ozet ozetle soru sorular en cok daha').split(' '));
// Türkçe ekler sonda olduğu için sözcükler ilk 5 harfle karşılaştırılır; "kitap / kitabı" gibi yumuşamalar eşitlenir.
const fold = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');
const terms = (s) => (fold(s).match(/[\p{L}\d]+/gu) || []).filter((w) => !STOP.has(w))
  .map((w) => w.slice(0, 5).replace(/b$/, 'p').replace(/d$/, 't').replace(/g$/, 'k'));

function passages(note) {
  const out = [];
  for (const paragraph of note.content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)) {
    let current = '';
    const pieces = paragraph.length <= MAX_PASSAGE ? [paragraph] : paragraph.split(/(?<=[.!?:;])\s+|\n/)
      .flatMap((s) => s.match(new RegExp(`[^]{1,${MAX_PASSAGE}}`, 'g')) || []);
    for (const piece of pieces) {
      if (current && current.length + piece.length + 1 > MAX_PASSAGE) { out.push(current); current = ''; }
      current += (current ? ' ' : '') + piece;
    }
    if (current) out.push(current);
  }
  return out.map((text, i) => ({ note, i, text, words: [...terms(note.title), ...terms(text)] }));
}

function findPassages(query) {
  const all = notes.flatMap(passages);
  const mean = all.reduce((n, p) => n + p.words.length, 0) / (all.length || 1);
  const score = (p) => [...new Set(query)].reduce((sum, t) => {
    const f = p.words.filter((w) => w === t).length;
    if (!f) return sum;
    const df = all.filter((q) => q.words.includes(t)).length;
    return sum + Math.log(1 + (all.length - df + 0.5) / (df + 0.5)) * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * p.words.length / mean));
  }, 0);
  let size = 0;
  return all.map((p) => ({ ...p, score: score(p) })).filter((p) => p.score > 0).sort((a, b) => b.score - a.score)
    .filter((p) => (size += p.text.length) <= MAX_PASSAGES);
}

function notesFor(message) {
  if (!notes.length) return '';
  const whole = notes.map((n) => `### ${n.title}\n${n.content}`).join('\n\n');
  if (whole.length <= MAX_NOTES) return whole;
  let query = terms(message);
  // "Peki neden?" gibi kısa bir devam sorusunda önceki soru da aranır.
  if (query.length < 3) query = [...query, ...terms([...history].reverse().find((m) => m.role === 'user')?.content || '')];
  const found = findPassages(query);
  if (found.length) {
    const byNote = [...new Set(found.map((p) => p.note))].map((n) => `### ${n.title}\n` +
      found.filter((p) => p.note === n).sort((a, b) => a.i - b.i).map((p) => p.text).join('\n[...]\n'));
    return `(Notların tamamı değil, soruyla ilgili bölümleri. Bütün notlar: ${notes.map((n) => n.title).join('; ')})`.slice(0, 1500) +
      `\n\n${byNote.join('\n\n')}`;
  }
  // Genel soru: her nottan kısaca, sığıyorsa ana noktalarıyla
  const share = Math.max(80, Math.floor(MAX_NOTES / notes.length) - 60);
  const cut = (t, n) => (t.length > n ? `${t.slice(0, n)}...` : t);
  const short = (n) => (n.summary && n.summary.short) || cut(n.content, 300);
  const part = (n, text) => `### ${n.title}\n${text}`;
  const detailed = notes.map((n) => part(n, [short(n), ...((n.summary && n.summary.key_points) || []).map((p) => '- ' + p)].join('\n'))).join('\n\n');
  return detailed.length <= MAX_NOTES ? detailed : notes.map((n) => part(n, cut(short(n), share))).join('\n\n').slice(0, 2 * MAX_NOTES);
}
const notesContext = notesFor(v.message);

let system = [
  'Sen üniversite öğrencilerine ders çalışmada yardım eden bir yapay zekâ asistanısın.',
  'KURALLAR:',
  '1. Yanıtını YALNIZCA Türkçe yaz. Çince, Japonca, Korece veya Kiril alfabesinden tek bir karakter bile kullanma.',
  '2. Açık, doğru ve öğretici ol; gerekiyorsa kısa bir örnek ver.',
  '3. Emin olmadığın bilgiyi uydurma; bilmiyorsan bunu açıkça söyle.',
  '4. Yanıtın en fazla 250 kelime olsun.',
  '5. Terimleri ders ve akademik anlamıyla yorumla (ör. "zincir kuralı" türevde bir kuraldır); soru belirsizse en olası akademik anlamı seç.',
  '6. Matematiksel ifadeleri LaTeX kullanmadan düz metinle yaz (ör. f\'(x) = 3x^2, lim (h→0), (a + b)/c). \\frac, \\[ gibi komutlar kullanma.',
].join('\n');
if (notesContext) {
  system += `\n\nAşağıda öğrencinin "${courseName}" dersine ait notları var. ` +
    'Soruyu öncelikle bu notlara dayanarak yanıtla. Notlarda olmayan bir bilgi verirsen bunun ' +
    `genel bilgi olduğunu belirt.\n\n<notlar>\n${notesContext}\n</notlar>`;
}

// Otomatik model seçimi (kullanıcı elle seçmediyse):
// matematik / kod / sayısal sorular → akıl yürütmesi güçlü model (qwen2.5:7b),
// Türkçe anlatım → Türkçesi doğal model (gemma3:4b). Model adları .env'den gelir.
// Kelimeler yalnızca sözcük başında aranır: "standart" içindeki "dart" sayılmaz, "türevi" sayılır.
// "program" listede yoktur, çünkü "çalışma programı" bir kod sorusu değildir.
const REASONING_WORDS = ['türev', 'integral', 'limit', 'denklem', 'hesapla', 'matris', 'olasılık', 'fonksiyon',
  'ispat', 'formül', 'matematik', 'geometri', 'fizik', 'kimya', 'istatistik', 'algoritma', 'python', 'java',
  'dart', 'sql', 'mysql', 'postgresql', 'kod', 'programlama'];
const haystack = `${v.message} ${courseName || ''}`.toLocaleLowerCase('tr');
const hit = REASONING_WORDS.find((w) => new RegExp(`(^|[^\\p{L}])${w}`, 'u').test(haystack));
// İşlem işareti: solunda sayı ya da tek harfli değişken, sağında sayı, parantez ya da tek harfli değişken.
const formula = /(?:\d|(?<!\p{L})\d*[a-z])\s*[+*^=×÷]\s*(?:[-\d(√]|[a-z](?!\p{L}))|f\(x\)|√|∫|```/iu.test(v.message);
// "5-10 dakika", "2026-2027" ve "24/7" işlem değildir; "-" ve "/" ancak bir sonuç soruluyorsa işlem sayılır.
const asksResult = /\d\s*[-/]\s*[\d(]/.test(v.message) && /(^|[^\p{L}])(kaç eder|kaçtır|sonuc|çöz)/u.test(haystack);
const mathLike = formula || asksResult;
const route = mathLike || hit ? 'reasoning' : 'text';
const route_reason = v.model
  ? 'elle seçildi'
  : route === 'reasoning' ? (mathLike ? 'matematiksel ifade' : `${hit} konusu`) : 'Türkçe anlatım';

const textModel = $env.LLM_MODEL || 'gemma3:4b';
const reasoningModel = $env.LLM_MODEL_REASONING || textModel;
const primary = v.model || (route === 'reasoning' ? reasoningModel : textModel);

const now = Date.now();
const nowIso = new Date(now).toISOString();
const conversation = isNew
  ? { id: crypto.randomUUID(), user_id: v.user_id, course_id: courseId,
      title: v.message.replace(/\s+/g, ' ').slice(0, 60), created_at: nowIso, updated_at: nowIso }
  : { id: conv.id, updated_at: nowIso };

return [{
  json: {
    valid: true,
    is_new: isNew,
    conversation,
    user_message: { id: crypto.randomUUID(), conversation_id: conversation.id, user_id: v.user_id,
      role: 'user', content: v.message, model: null, seq: now, created_at: nowIso },
    model: v.model, // null ise otomatik: route'a göre LLM_MODEL veya LLM_MODEL_REASONING
    route,
    route_reason,
    // 1. ve 2. deneme birincil modelle; 3. deneme diğer modelle (yedek) yapılır
    primary_model: primary,
    fallback_model: primary === textModel ? reasoningModel : textModel,
    messages: [
      { role: 'system', content: system },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      // Dil hatırlatması son mesaja eklenir (küçük modeller sistem mesajındaki dil kuralını uzun yanıtta unutabiliyor).
      // Veritabanına kullanıcının yazdığı metin olduğu gibi kaydedilir.
      { role: 'user', content: `${v.message}\n\n(Yanıtını yalnızca Türkçe yaz; Çince veya başka bir alfabe kullanma.)` },
    ],
  },
}];
