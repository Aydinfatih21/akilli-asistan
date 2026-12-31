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
22'sinde birden çok doğru şık var, 9'u anlaşılmıyor. Biçim denetimi bunu göremez; ikinci çözüm bu yüzden eklendi (aşağıda).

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

### İkinci çözüm: anahtarı görmeyen model hatalı soruyu yakalıyor mu?

Aynı 200 soru, cevap anahtarı gösterilmeden iki modele üç biçimde çözdürüldü
([çalıştırma](https://github.com/Aydinfatih21/akilli-asistan/actions/runs/52653402731)). Soru, yalnızca çözüm anahtardaki şıkla
birebir uyuşursa kaldı.

- **tek:** doğru şıkkın harfini yaz.
- **hepsi:** doğru olabilecek bütün şıkları işaretle.
- **gerekce:** önce en çok iki cümlelik gerekçe yaz, sonra doğru olabilecek bütün şıkları işaretle.

| Çözen ve biçim | 1. çalıştırma: sağlam / kalan | 2. çalıştırma: sağlam / kalan | Hepsi |
|---|---|---|---|
| eleme yok | 74 / 100 (%74) | 71 / 100 (%71) | 145 / 200 (%73) |
| gemma3:4b, tek | 64 / 76 (%84) | 65 / 80 (%81) | 129 / 156 (%83) |
| qwen2.5:7b, tek | 71 / 86 (%83) | 69 / 82 (%84) | 140 / 168 (%83) |
| öteki model, tek | 66 / 79 (%84) | 65 / 78 (%83) | 131 / 157 (%83) |
| iki model, tek | 61 / 72 (%85) | 63 / 72 (%88) | 124 / 144 (%86) |
| gemma3:4b, hepsi | 39 / 42 (%93) | 41 / 46 (%89) | 80 / 88 (%91) |
| qwen2.5:7b, hepsi | 59 / 72 (%82) | 62 / 68 (%91) | 121 / 140 (%86) |
| öteki model, hepsi | 48 / 59 (%81) | 52 / 57 (%91) | 100 / 116 (%86) |
| iki model, hepsi | 32 / 35 (%91) | 37 / 42 (%88) | 69 / 77 (%90) |
| gemma3:4b, gerekce | 48 / 54 (%89) | 51 / 58 (%88) | 99 / 112 (%88) |
| **qwen2.5:7b, gerekce** | **70 / 80 (%88)** | **62 / 71 (%87)** | **132 / 151 (%87)** |
| öteki model, gerekce | 56 / 66 (%85) | 53 / 59 (%90) | 109 / 125 (%87) |
| iki model, gerekce | 46 / 49 (%94) | 44 / 47 (%94) | 90 / 96 (%94) |

Kural 1. çalıştırmada seçildi: kalan sağlam soru sayısı eksi kalan hatalı soru sayısı en yüksek olan (70 - 10 = 60). 2. çalıştırma
yalnızca sınamak için kullanıldı. Seçilen kural 55 hatalı sorunun 36'sını eliyor, 145 sağlam sorunun 13'ünü kaybettiriyor. Yanlış
anahtarlı 24 sorudan 7'si, birden çok doğru şıklı 22 sorudan 8'i, anlaşılmaz 9 sorudan 4'ü gözden kaçıyor.

- İki modele birden sormak %94'e çıkarıyor ama soruların yarısını eliyor; iki kat soru üretmek gerekirdi.
- Soruyu öteki modele çözdürmek, hep `qwen2.5:7b`'ye çözdürmekten iyi değil. `qwen2.5:7b` kendi yazdığı soruların hatalarını da buluyor
  (78 / 100'den 74 / 80'e).
- Yazım kurallarında ikinci çözüm de yetmiyor: kalan 11 sorudan yalnızca 4'ü sağlam.
- Bedeli: ekran kartsız GitHub bilgisayarında soru başına ortalama 17 sn.

### Uygulamada ne kadar işe yarıyor?

Yukarıdaki sayılar, değişiklikten önce üretilmiş sorulardan geliyor. Uygulama daha sonra aynı 10 nottan, modeli nota göre kendisi
seçerek ve yeni adımı kullanarak 20 test üretti
([çalıştırma](https://github.com/Aydinfatih21/akilli-asistan/actions/runs/52662313980)). Sorular, ikinci çözümün kararı görülmeden
notlarla karşılaştırıldı.

| | Sağlam soru |
|---|---|
| Önce, aynı model seçimiyle | 75 / 100 |
| İkinci çözümle üretilen testler | **79 / 100** |

Kazanç, kayıtlı sorulardaki kadar büyük değil; bu fark rastlantı da olabilir. Testlere giren 21 hatalı sorunun 18'ini ikinci çözüm onaylamıştı. En çok hata
yazım kurallarında (10 sorudan 7'si) ve Bayes teoreminde (10 sorudan 6'sı). Küçük bir model, sağlam soru yazamadığı konuda iyi bir
denetçi de olmuyor. Adım yine de duruyor, çünkü kayıtlı sorularda ayrılan yarıda işe yaradı ve ekran kartıyla bedeli küçük. Denenecek
ilk şey, ikinci çözümü daha büyük bir modele yaptırmak.

Veriler: [yeni testler](../tools/n8n-gen/eval/results_new_tests.json),
[hatalı bulunanlar](../tools/n8n-gen/eval/faulty_new_tests.json). Tablolar `node tools/n8n-gen/eval/check.mjs` ile, testler
`node tools/n8n-gen/eval/run.mjs otomatik` ile yeniden üretilir.

### Sohbet, notlardaki ayrıntıyı buluyor mu?

Sohbet eskiden modele notların kayıtlı özetlerini veriyor, 6.000 karakterden sonrasını kesiyordu. Şimdi notlar kısaysa bütünüyle, uzunsa
soruyla en çok ortak sözcüğü olan bölümleriyle gidiyor (sözcüklerin ilk beş harfiyle BM25). 10 notun tek derste durduğu 30 ayrıntı sorusu,
arama yazılmadan önce ve nottakinden farklı sözcüklerle hazırlandı
([çalıştırma](https://github.com/Aydinfatih21/akilli-asistan/actions/runs/52968353450)).

| | Doğru yanıt | Modele giden karakter | Soru başına süre |
|---|---|---|---|
| Önce: özetler | 17 / 30 | 6.847 | 16,5 sn |
| Şimdi: ilgili bölümler | **28 / 30** | 2.319 | 16,1 sn |

Önceki sürüm "Tanzimat Fermanını Sultan Abdülmecid okudu" ve "Meclis-i Mebusan 1909'da açıldı" demişti; ikisinin de doğrusu notlarda
yazıyor. Aranan bölüm 30 sorunun 29'unda ilk sırada çıkıyor. Hâlâ yanlış olan iki yanıtta bölüm bulunmuş, ama model onu eksik
aktarmış. Yanıtları sabit kalıplar değerlendirdi; elle okununca iki karar önceki sürümde değişiyor (biri lehine, biri aleyhine), toplam
aynı kalıyor. Arama anlamı değil sözcükleri karşılaştırır: notla hiç ortak sözcüğü olmayan soruya özetler gider.

**Sınırlar:** 10 not küçük bir örneklemdir. Soruları notlarla büyük bir dil modeli karşılaştırdı; kararları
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
