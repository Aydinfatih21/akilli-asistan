# Model Karşılaştırması ve Otomatik Model Seçimi

Donanım: RTX 4060 Laptop (8 GB VRAM), 32 GB RAM. İki model de VRAM'e tam sığar (`ollama ps` → `100% GPU`).

| Model | Boyut | Bağlam (projede) |
|---|---|---|
| `qwen2.5:7b` | ~4,7 GB | `num_ctx: 8192` |
| `gemma3:4b` | ~3,3 GB | `num_ctx: 8192` |

## Ölçüm (Aralık 2026)

İki model, uygulamanın kendi komut metinleri ve denetimleriyle 10 ders notu ve 10 sohbet sorusu üzerinde ikişer kez çalıştırıldı.
Her not için bir özet ve 5 soruluk bir test üretildi. Ölçüm GitHub'ın bilgisayarlarında yapıldı
([çalıştırma](https://github.com/Aydinfatih21/akilli-asistan/actions/runs/52615046066)). Notlar, bütün çıktılar ve kararlar
[tools/n8n-gen/eval](../tools/n8n-gen/eval) klasöründedir; tablolar `node tools/n8n-gen/eval/report.mjs` ile yeniden basılır.

| | `gemma3:4b` | `qwen2.5:7b` |
|---|---|---|
| İlk denemede denetimden geçen (özet, test, sohbet) | 59 / 60 | 59 / 60 |
| En çok 3 denemede geçen | 60 / 60 | 60 / 60 |
| Denetimin elediği tek tek sorular | 10 / 110 | 10 / 112 |
| **Geçen sorulardan gerçekten doğru olan** | **67 / 100** | **78 / 100** |

Biçim neredeyse her zaman doğru, içerik değil. Denetimden geçen 200 sorunun 55'i hatalıydı: 24'ünde cevap anahtarı yanlış,
22'sinde birden çok doğru şık var, 9'u anlaşılmıyor. Kod bunu göremez, bu yüzden sonuç ekranı öğrenciyi uyarır.

| Not | `gemma3:4b` | `qwen2.5:7b` |
|---|---|---|
| Türev kuralları | 6 / 10 | 9 / 10 |
| Ohm ve Kirchhoff yasaları | 5 / 10 | 10 / 10 |
| Fotosentez | 8 / 10 | 9 / 10 |
| Mitoz ve mayoz | 7 / 10 | 8 / 10 |
| Süreçler ve iş parçacıkları | 8 / 10 | 8 / 10 |
| SQL sorguları | 9 / 10 | 10 / 10 |
| Koşullu olasılık ve Bayes teoremi | 5 / 10 | 5 / 10 |
| Osmanlı yenileşme hareketleri | 10 / 10 | 10 / 10 |
| Arz ve talep | 8 / 10 | 6 / 10 |
| Yazım kuralları: de, ki, mi | 1 / 10 | 3 / 10 |

- Formüllü üç notta (türev, Ohm, Bayes) `qwen2.5:7b` daha iyi: 24 / 30'a karşı 16 / 30. Uygulama bu notları ona gönderir. Ölçümden
  önce Ohm notu `gemma3:4b`'ye gidiyordu; seçim kuralına eşitlik sayısı eklendi.
- Sözel yedi notta fark küçük: 54 / 70'e karşı 51 / 70. Burada `gemma3:4b` seçilir, çünkü daha hızlıdır (ekran kartsız GitHub
  bilgisayarında test başına ortalama 130 sn, `qwen2.5:7b` 208 sn).
- Yazım kuralları gibi "hangisi doğru yazılmıştır" soruları iki model için de çok zor.
- 120 çıktının hiçbirinde Çince ya da Kiril karakter görülmedi.

**Sınırlar:** 10 not küçük bir örneklemdir. Soruları notlarla karşılaştıran, projede kullanılan yapay zekâ asistanı Claude'dur; kararları
bir öğretmen denetlemedi. Hatalı soruların listesi ve gerekçeleri [faulty.json](../tools/n8n-gen/eval/faulty.json) dosyasındadır.

---

> Aşağıdaki bölümler geliştirme sırasındaki ilk gözlemlerdir (Kasım 2026). Az sayıda denemeye dayanır; tasarım kararlarının nereden
> geldiğini gösterir.

## 1. Türkçe tutarlılığı

İlk kurulum testinde, dil kuralı olmayan basit bir promptla `qwen2.5:7b` cümlenin ortasında Çinceye geçti:

> Flutter, Google tarafından geliştirilen bir UI köprü kitlesi框架,用于创建跨平台的移动和桌面应用。

Prompta *"Sadece Türkçe yanıt ver, başka dilde karakter kullanma"* kuralı eklendiğinde iki model de
temiz Türkçe üretti; `gemma3:4b`'nin cümleleri daha doğaldı.

**Alınan önlem:** Tüm promptlarda Türkçe kuralı + koddan Türkçe dışı karakter denetimi
(Çince, Japonca, Korece, Kiril). Denetimden geçmeyen çıktı yeniden üretilir (en fazla 3 deneme).

## 2. Test üretimi (aynı Flutter notu, 5 soru, orta zorluk)

| | `qwen2.5:7b` | `gemma3:4b` |
|---|---|---|
| Şemaya uygunluk | ✅ | ✅ |
| Soru kalitesi | 1 soru bozuk: *"Widget'ların hangi temel yapı taşıdır?"* — hem Türkçesi düşük hem cevabı kendi içinde veriyor | 5 sorunun 5'i anlamlı; seçenekler daha açıklayıcı |

**Alınan önlemler:** Prompta "doğru cevabı soru metninde verme" ve "dil bilgisi açısından düzgün yaz"
kuralları eklendi; doğru cevap metnini içeren sorular kodda reddedilip yeniden üretiliyor.

## 3. Kişisel öneri (aynı yanlış cevaplar)

| | `qwen2.5:7b` | `gemma3:4b` |
|---|---|---|
| Zayıf konuları anma | 2 konudan yalnızca 1'ini andı | 3 konunun 3'ünü de andı |
| Biçim | Kısa, ifade biraz yapay ("unuttun gibi") | Uzun (5 paragraf), "Merhaba" ile başladı, %40 puanda "Tebrikler" dedi |
| Süre (puanlama + öneri) | ~6,4 sn | ~9,3 sn |

**Alınan önlemler:** Öneri artık koddan denetleniyor: selamlamayla başlayan, puan %80'in altındayken
"Tebrikler" diyen, 8 cümleden uzun olan veya zayıf konuları anmayan öneri reddedilip yeniden üretiliyor.
3 denemede de olmazsa yanlış konulardan **kural tabanlı yedek öneri** kullanılıyor ve nedeni
`recommendation_issue` alanında dönüyor.

## 4. Karar: soruya göre otomatik seçim

Tek bir model her işte en iyisi değildi. Bu yüzden iş akışları modeli işe göre seçer:

| İş | Model | Gerekçe |
|---|---|---|
| Not özeti, hap bilgi kartları | `gemma3:4b` | Türkçe anlatım kalitesi |
| Kişisel öneri | `gemma3:4b` | Tüm zayıf konuları kapsadı; biçim sorunları kodla denetleniyor |
| Genel sohbet | `gemma3:4b` | Doğal Türkçe |
| Sohbette matematik / kod / sayısal soru | `qwen2.5:7b` | Akıl yürütme ve sembolik ifadelerde daha güçlü |
| Formül yoğun nottan test | `qwen2.5:7b` | Sayısal soru ve seçeneklerde daha isabetli |
| Sözel nottan test | `gemma3:4b` | Daha anlamlı soru ve seçenekler |

Sohbette seçim; sorudaki matematiksel ifadelere (`2x + 3 = 7`, `x^2`, `f(x)`, `√`, kod bloğu) ve
anahtar kelimelere (türev, integral, denklem, algoritma, python, …) göre; testte ise nottaki sembol
yoğunluğuna, eşitlik sayısına ve anahtar kelime sayısına göre yapılır. Seçimin nedeni yanıtta döner ve uygulamada her
yanıtın altında görünür (ör. `qwen2.5:7b · matematiksel ifade`). Kullanıcı isterse
**Ayarlar → Gelişmiş** bölümünden modeli elle sabitleyebilir; elle seçim her zaman önceliklidir.

Model adları `.env` dosyasından gelir (`LLM_MODEL`, `LLM_MODEL_2`); kod değiştirmeden başka modellerle
denenebilir.
