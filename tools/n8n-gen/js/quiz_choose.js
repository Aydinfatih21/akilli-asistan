// Teste girecek soruları seçer: önce çözümü anahtarla uyuşanlar, yetmezse kalanlar (checked: false).
// Çözen model yanıt vermezse test yine oluşur; o sorular da checked: false olur ve sonuç ekranında belirtilir.
const crypto = require('crypto');
const count = $('Test: istek').first().json.count;
const asked = $('Test: çözüm istekleri').all();
const replies = $input.all();
const all = asked.map(({ json: { question } }, i) => {
  let correct = [];
  try { correct = [...new Set(JSON.parse(replies[i].json.message.content).correct)]; } catch (e) { /* yanıt yok ya da bozuk */ }
  // Çözen model birden çok şıkkı doğru buluyorsa soru tek cevaplı değildir
  return { ...question, checked: correct.length === 1 && correct[0] === 'ABCD'[question.correct_index] };
});
const out = [...all.filter((q) => q.checked), ...all.filter((q) => !q.checked)].slice(0, count);

// Doğru cevap konumlarını DENGELİ dağıt: her 4 soruda A/B/C/D birer kez (sırası rastgele).
// Böylece "doğru cevap hep A" gibi bir örüntü oluşamaz; yanlış şıklar da karıştırılır.
const shuffle = (a) => { for (let k = a.length - 1; k > 0; k--) { const m = crypto.randomInt(k + 1); [a[k], a[m]] = [a[m], a[k]]; } return a; };
let slots = [];
while (slots.length < out.length) slots.push(...shuffle([0, 1, 2, 3]));
slots = shuffle(slots.slice(0, out.length));
out.forEach((q, i) => {
  const correct = q.options[q.correct_index];
  const others = shuffle(q.options.filter((_, k) => k !== q.correct_index));
  others.splice(slots[i], 0, correct);
  q.options = others;
  q.correct_index = slots[i];
});

return [{ json: { questions: out, model: asked[0].json.model, examined: all.length, disagreed: all.filter((q) => !q.checked).length } }];
