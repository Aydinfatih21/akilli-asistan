// Sahte Ollama yanıtları. Simülatör doğrudan çağırır; `node fake_ollama.mjs` ise aynı yanıtları
// gerçek n8n için HTTP üzerinden verir (GitHub'daki uçtan uca test bunu kullanır).
import http from 'node:http';
import { pathToFileURL } from 'node:url';

export function fakeReply(body) {
  if (body.format?.properties?.correct) { // soruyu anahtarsız çözme: sahte sorularda doğru şık "Dart"
    const letter = body.messages[1].content.match(/^([A-D])\) Dart$/m);
    return JSON.stringify({ reason: 'Notta yazıyor.', correct: [letter ? letter[1] : 'A'] });
  }
  if (body.format?.properties?.questions) {
    const n = body.format.properties.questions.minItems;
    return JSON.stringify({ questions: Array.from({ length: n }, (_, i) => ({
      question: `Soru ${i + 1}: Flutter uygulamaları hangi dille yazılır? (${i + 1})`,
      options: ['Java', 'Dart', 'Python', 'C#'], correct_answer: 'Dart',
      explanation: 'Flutter, Dart dilini kullanır.', topic: i % 2 ? 'Dart dili' : 'Widget türleri' })) });
  }
  if (body.format?.properties?.short) {
    return JSON.stringify({ short: 'Flutter, Google tarafından geliştirilen bir arayüz aracıdır.',
      key_points: ['Dart dilini kullanır.', 'Çok platformludur.', 'Arayüz widgetlardan oluşur.'],
      keywords: ['Flutter', 'Dart', 'Widget'],
      flashcards: [{ front: 'Flutter dili', back: 'Dart' }, { front: 'Durumsuz widget', back: 'StatelessWidget' },
        { front: 'Durumlu widget', back: 'StatefulWidget' }, { front: 'Arayüzü yenileme', back: 'setState çağrılır.' }] });
  }
  if (body.messages[0].content.includes('kişisel çalışma önerisi')) {
    const topics = [...new Set([...body.messages[1].content.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]))];
    return topics.length
      ? `${topics.join(' ve ')} konularını yeniden çalışmalısın. Notlarını tekrar oku ve yanlış soruların açıklamalarını incele.`
      : 'Tüm soruları doğru yanıtladın, harika iş çıkardın. Bir sonraki adımda zor seviyede yeni bir test dene.';
  }
  return 'Bu, Türkçe bir örnek yanıttır ve öneri olarak da yeterince uzundur.';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  http.createServer(async (req, res) => {
    let text = '';
    for await (const part of req) text += part;
    const body = text ? JSON.parse(text) : {};
    const reply = req.url === '/api/chat'
      ? { model: body.model, message: { role: 'assistant', content: fakeReply(body) }, done: true }
      : { models: [] };
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(reply));
  }).listen(11434, () => console.log('Sahte Ollama 11434 numaralı portta'));
}
