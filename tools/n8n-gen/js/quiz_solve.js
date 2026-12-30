// Her soruyu cevap anahtarı OLMADAN yeniden çözdürecek istekleri hazırlar (soru başına bir öğe).
// Çözüm anahtarla uyuşmuyorsa soru büyük olasılıkla hatalıdır. Ölçüm: docs/model-karsilastirma.md
const crypto = require('crypto');
const n = $('Test: not').first().json;
const LETTERS = ['A', 'B', 'C', 'D'];
// Modeller doğru cevabı çoğunlukla ilk sıraya yazar; sıra ipucu vermesin diye şıklar karıştırılır.
const shuffle = (a) => { for (let k = a.length - 1; k > 0; k--) { const m = crypto.randomInt(k + 1); [a[k], a[m]] = [a[m], a[k]]; } return a; };
const v = $input.first().json;
return v.questions.map((q) => {
  const correct = q.options[q.correct_index];
  const options = shuffle([...q.options]);
  return {
    json: {
      model: v.model, // soruları yazan model
      question: { ...q, options, correct_index: options.indexOf(correct) },
      body: {
        model: $env.LLM_MODEL_REASONING || $env.LLM_MODEL,
        stream: false,
        format: {
          type: 'object',
          properties: {
            reason: { type: 'string', maxLength: 400 },
            correct: { type: 'array', items: { type: 'string', enum: LETTERS }, maxItems: 4 },
          },
          required: ['reason', 'correct'],
        },
        options: { temperature: 0, num_ctx: 8192, num_predict: 400, seed: 1 },
        messages: [
          { role: 'system', content: 'Sen dikkatli bir sınav denetçisisin. Önce "reason" alanında soruyu ders notuna göre en çok iki cümleyle çöz. Sonra "correct" alanına sorunun doğru cevabı olabilecek BÜTÜN seçeneklerin harflerini yaz. Hiçbiri doğru değilse boş liste ver.' },
          { role: 'user', content: `Ders notu:\n${n.content}\n\nSoru: ${q.question}\n${options.map((o, k) => `${LETTERS[k]}) ${o}`).join('\n')}` },
        ],
      },
    },
  };
});
