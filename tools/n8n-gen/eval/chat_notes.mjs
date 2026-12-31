// Sohbet, notlardaki ayrıntılarla ilgili soruları doğru cevaplıyor mu? 10 notun tek derste durduğu 30 soru.
//   node tools/n8n-gen/eval/chat_notes.mjs                              # cevap modele giden metinde var mı? (model gerekmez)
//   node tools/n8n-gen/eval/chat_notes.mjs sonuc.json [ollama adresi]   # gerçek modelle, uygulamanın model seçimiyle
// WF_DIR ile başka bir sürümün iş akışları ölçülebilir. Yanıtları sabit kalıplar değerlendirir.
import fs from 'node:fs';
import { api, db, ollama } from '../test/sim.mjs';
import { notes } from './inputs.mjs';
import { noteQuestions } from './note_questions.mjs';

const [target, url = 'http://127.0.0.1:11434'] = process.argv.slice(2);
if (target) ollama.live = url;
const summaries = JSON.parse(fs.readFileSync(new URL('results.json', import.meta.url), 'utf8'))
  .filter((r) => r.task === 'özet' && r.model === 'gemma3:4b');
const must = (r) => { if (!r.json?.ok) throw new Error(r.text); return r.json.data; };
const token = must(api('auth/register', { name: 'Ölçüm', email: 'olcum@ornek.com', password: 'gizli123' })).token;
const course_id = must(api('courses/create', { name: 'Karışık notlar' }, token)).course.id;
for (const [title, content] of notes) {
  const { id } = must(api('notes/create', { course_id, title, content }, token)).note;
  db.notes.find((n) => n.id === id).summary = summaries.find((s) => s.item === title).output; // daha önce ölçülen özet
}
const results = noteQuestions.map(([note, question, passage, right]) => {
  ollama.requests.length = 0;
  const r = api('chat/send', { course_id, message: question }, token);
  const shown = r.runs["Soru: hazırla"][0][0][0].json.messages[0].content;
  const reply = r.json.data?.reply.content ?? r.json.error.message;
  const result = { note, question, in_context: shown.includes(passage), characters: shown.length };
  if (target) Object.assign(result, { model: r.json.data?.reply.model, right: right.test(reply), reply, seconds: ollama.seconds.splice(0) });
  if (target) console.log(`${result.in_context ? 'var' : 'YOK'} ${result.right ? 'doğru ' : 'YANLIŞ'} ${question} → ${reply.replace(/\s+/g, ' ').slice(0, 150)}`);
  return result;
});
const n = (key) => results.filter((r) => r[key]).length;
console.log(`cevap modele giden metinde: ${n('in_context')} / ${results.length}` + (target ? `, doğru yanıt: ${n('right')} / ${results.length}` : ''));
if (!target) for (const r of results.filter((x) => !x.in_context)) console.log('  yok:', r.question);
if (target) fs.writeFileSync(target, JSON.stringify(results, null, 1) + '\n');
