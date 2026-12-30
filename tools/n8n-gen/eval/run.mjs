// Yerel modellerin çıktısı kod doğrulamasından ilk denemede ne sıklıkla geçiyor?
// İş akışlarını simülatörde çalıştırır, ama model yanıtları gerçek Ollama'dan gelir.
//   node tools/n8n-gen/eval/run.mjs gemma3:4b sonuc.json [ollama adresi]
// Model yerine "otomatik" yazılırsa uygulamadaki gibi nota göre seçilir ve yalnızca testler üretilir.
import fs from 'node:fs';
import { api, ollama } from '../test/sim.mjs';
import { notes, questions } from './inputs.mjs';

const [name, target, url = 'http://127.0.0.1:11434'] = process.argv.slice(2);
const auto = name === 'otomatik';
const model = auto ? null : name;
if (!target) throw new Error('kullanım: node run.mjs <model> <çıktı.json> [ollama adresi]');
ollama.live = url;

const must = (r) => { if (!r.json?.ok) throw new Error(r.text); return r.json.data; };
const token = must(api('auth/register', { name: 'Ölçüm', email: 'olcum@ornek.com', password: 'gizli123' })).token;
const course = must(api('courses/create', { name: 'Ölçüm' }, token)).course.id;
const records = [];

function record(task, item, validator, response, output) {
  const attempts = (response.runs[validator] || []).map(([out]) => {
    const { valid, problem, rejected, examined, cleaned, model: used } = out[0].json;
    return { model: used, valid, problem, rejected, examined, cleaned };
  });
  records.push({ task, item, model: name, attempts, seconds: ollama.seconds.splice(0), output: output(response.json) });
  const last = records.at(-1);
  console.log(`${task}: ${item} → ${last.attempts.map((a) => (a.valid ? 'geçti' : a.problem)).join(' | ')} (${last.seconds.join('+')} sn)`);
  fs.writeFileSync(target, JSON.stringify(records, null, 1) + '\n');
}

for (const [title, content] of notes) {
  const note = must(api('notes/create', { course_id: course, title, content }, token)).note.id;
  if (!auto) record('özet', title, 'Özet: yanıtı doğrula', api('notes/summarize', { note_id: note, model }, token),
    (j) => j.data?.summary ?? j.error);
  const quiz = api('quizzes/generate', { note_id: note, question_count: 5, model }, token);
  record('test', title, 'Test: yanıtı doğrula', quiz, () => {
    const chosen = quiz.runs['Test: soruları seç']?.[0][0][0].json;
    return chosen ? chosen.questions : quiz.json.error;
  });
}
for (const message of auto ? [] : questions) {
  record('sohbet', message, 'Yanıtı doğrula', api('chat/send', { message, model }, token),
    (j) => j.data?.reply.content ?? j.error);
}
