# Akıllı Ders ve Soru Asistanı

[![tests](https://github.com/Aydinfatih21/akilli-asistan/actions/workflows/tests.yml/badge.svg)](https://github.com/Aydinfatih21/akilli-asistan/actions/workflows/tests.yml) [English](README.md)

Öğrencinin ders notlarını **özetleyen**, notlardan **çoktan seçmeli test üreten**, testi **kodla puanlayan**
ve hatalarına göre — geçmiş testlerini de hesaba katarak — **kişisel çalışma önerisi** veren, tamamen
**yerel** çalışan yapay zekâ destekli mobil ders asistanı.

**Flutter** (Android) · **n8n** (webhook iş akışları) · **Ollama** (yerel LLM) · **MongoDB** · **Docker Compose**

[Demo videosu](docs/demo-videosu.mp4)

![Sistem mimarisi](docs/architecture.png)

---

## İçindekiler

- [Ne yapar?](#ne-yapar)
- [Ekran görüntüleri](#ekran-görüntüleri)
- [Özellikler](#özellikler)
- [Mimari ve teknik kararlar](#mimari-ve-teknik-kararlar)
- [Kurulum](#kurulum)
- [Testler](#testler)
- [Proje yapısı](#proje-yapısı)
- [Bilinen sınırlamalar](#bilinen-sınırlamalar)

---

## Ne yapar?

1. Bir ders notu gönderilir (metin yapıştırma, **TXT** veya **PDF** dosyası).
2. Notun **özeti** alınır: kısa özet, ana noktalar, anahtar kavramlar ve **hap bilgi kartları**.
3. Aynı nottan **5-10 soruluk test** oluşturulur (kolay / orta / zor).
4. Test uygulamada çözülür; doğru cevaplar teslimden önce telefona hiç gönderilmez.
5. Sistem puanı **kodla** hesaplar, zayıf konuları çıkarır ve yapay zekâ **kişiselleştirilmiş öneri** üretir.
   Aynı konuda önceki testlerde de hata yapıldıysa bunu ayrıca vurgular.

## Ekran görüntüleri

| Giriş | Ana sayfa | Not ve özet |
|---|---|---|
| ![](docs/screenshots/01-giris.png) | ![](docs/screenshots/02-ana-sayfa.png) | ![](docs/screenshots/03-not-ozet.png) |

| Hap bilgi kartları | Test | Sonuç ve öneri |
|---|---|---|
| ![](docs/screenshots/04-hap-bilgi.png) | ![](docs/screenshots/05-test.png) | ![](docs/screenshots/06-sonuc.png) |

| Sohbet (ders notlarıyla) | İstatistikler | Koyu mod |
|---|---|---|
| ![](docs/screenshots/07-sohbet.png) | ![](docs/screenshots/08-istatistik.png) | ![](docs/screenshots/09-koyu-mod.png) |

## Özellikler

### Temel iş akışları

| | İş akışı | Uç nokta | Öne çıkan |
|---|---|---|---|
| 1 | **Soru-cevap** | `/chat/send` | Derse bağlı sohbette o dersin notlarından soruyla ilgili bölümler verilir; son 10 mesaj geçmişi; yanıt Türkçe ve Markdown |
| 2 | **Not özetleme** | `/notes/summarize` | JSON şemalı özet + hap bilgi kartları; özet saklanır, tekrar istenirse model çağrılmaz |
| 3 | **Test oluşturma** | `/quizzes/generate` | JSON şeması ve soru bazında doğrulama; her soru anahtarsız yeniden çözülür, uyuşmayan elenir; **doğru cevap istemciye gönderilmez**; şıklar dengeli dağıtılır |
| 4 | **Performans değerlendirme** | `/quizzes/submit` | Puanlama kodla; zayıf + **tekrarlayan** konular; yapay zekâ önerisi, olmazsa kural tabanlı yedek öneri |

### Diğer özellikler

| Özellik | Durum |
|---|---|
| Sohbet geçmişini kullanıcı bazında saklama | ✅ Sohbet listesi, geçmiş, derse göre filtre |
| Ders bazlı sohbet ve başarı istatistikleri | ✅ İstatistik ekranı: ders ve konu bazlı başarı, son testler, gelişim eğilimi |
| Kullanıcı bazlı yetkilendirme | ✅ Kayıt/giriş, scrypt şifre özeti, token; her sorgu kullanıcıya göre filtrelenir |
| Farklı Ollama modelleri arasında seçim | ✅ **Otomatik model seçimi** + Ayarlar → Gelişmiş'te elle seçim |
| PDF yükleme | ✅ n8n *Extract From File* ile metin çıkarma, temizleme; bozuk / taranmış PDF için ayrı hata |
| RAG ile yalnızca notlara dayalı yanıt | ✅ Notlardan soruyla ilgili bölümler BM25 ile bulunur; 30 ayrıntı sorusunda doğru yanıt 17'den 28'e çıktı ([ölçüm](docs/model-karsilastirma.md)). Notlarda olmayan bilgi "genel bilgi" diye belirtilir |

- **Geçmişe dönük hata analizi:** aynı dersin önceki testlerinde aynı konuda hata yapıldıysa sonuç ekranında
  "Tekrarlayan hata" olarak gösterilir, öneri bu konular için farklı bir çalışma yöntemi önerir; İstatistik
  ekranında "3 testte hata" gibi tekrarlayan zayıflıklar listelenir. Model konu adlarını her testte farklı
  yazabildiği için ("Zincir kuralı" / "Zincir Kuralı uygulaması") konular normalize edilerek eşleştirilir.
- **Hap bilgi kartları:** özetle aynı yapay zekâ çağrısında üretilir; dokununca çevrilen kartlar.
- **Ders ve not yönetimi:** ders adını düzeltme, dersi tüm notları, testleri ve sohbetleriyle silme; dersi silmeden tek bir notu testleri ve sonuçlarıyla silme (onaylı).
- **Uzun not desteği:** 15.000 karakter sınırını aşan kısım kırmızı gösterilir; tek dokunuşla kırpılır.
- **Koyu mod:** Sistem / Açık / Koyu.

## Mimari ve teknik kararlar

```
Flutter ──HTTP/JSON + Bearer token──▶ n8n (7 workflow) ──▶ MongoDB (9 koleksiyon)
                                                     └──▶ Ollama (/api/chat)
```

Flutter yalnızca n8n webhook'larıyla konuşur; veritabanını ve modeli hiç görmez. Uç noktaların tamamı ve
JSON yapıları: **[docs/API.md](docs/API.md)**.

### Neden MongoDB?

Proje bir staj case study'si olarak başladı ([puanlama tablosu](docs/degerlendirme-kriterleri.md)); şirketin talimatıyla
veri katmanı MongoDB'dir.
İlişkisel veritabanının sağladığı güvenceler MongoDB'de şu şekilde karşılandı:

- **Şema doğrulaması** (`$jsonSchema`): hatalı belge veritabanı seviyesinde reddedilir
  (ör. bir soruda tam 4 şık, doğru cevap indeksi 0-3, e-posta küçük harf).
- **Tekil indeksler:** aynı e-posta, aynı kullanıcıda aynı ders adı, bir testin ikinci kez teslimi engellenir.
- **TTL indeksi:** süresi dolan oturumlar kendiliğinden silinir.
- **Sahiplik:** her sorgu `user_id` ile filtrelenir; başka kullanıcının verisi "bulunamadı" (404) döner.
- Test soruları doğru cevaplarıyla `quizzes` belgesine **gömülüdür**; istemciye giden yanıttan çıkarılır.

### Yapay zekâ çıktısına güvenmemek

Küçük yerel modeller zaman zaman bozuk JSON, eksik alan veya Türkçe yerine Çince karakter üretir.
Bu yüzden her yapay zekâ çağrısı aynı desenle korunur:

1. **Sıkı prompt** (yalnızca Türkçe, uzunluk, biçim kuralları) ve Ollama `format` ile **JSON şeması**.
2. **Koddan doğrulama:** şema, Türkçe dışı karakter (Çince/Japonca/Korece/Kiril), içerik kuralları
   (ör. doğru cevap şıklardan biri mi, soru cevabını kendi içinde veriyor mu, öneri zayıf konuları anıyor mu).
3. Kural bozulursa **en fazla 3 deneme**; sonra anlamlı bir hata (`502 AI_BAD_OUTPUT`) veya
   değerlendirmede kural tabanlı **yedek öneri** — puan her durumda döner.
   Tüm yapay zekâ çağrılarında 3. deneme **diğer modelle** yapılır (yedek model; sohbette yanıtın altında `yedek model` yazar).
   Testte model istenenin **yarısı kadar fazla soru** üretir; kurala uymayan sorular tek tek elenir, test bütünüyle reddedilmez.
   Uzun bir sohbet yanıtına yalnızca birkaç yabancı karakter kaçmışsa yanıt çöpe atılmaz, o karakterler silinir.
   Sohbette yanıt Çince/Kiril içerirse 2. deneme hemen diğer modelle yapılır; dil kuralı son kullanıcı mesajına da hatırlatılır.
   Modelin yazdığı LaTeX (`\frac`, `\lim`, `\[ \]`) uygulamada okunabilsin diye düz metne çevrilir.
4. **İkinci çözüm:** `qwen2.5:7b` her test sorusunu cevap anahtarını görmeden yeniden çözer. Önce kısa bir gerekçe yazar, sonra doğru
   olabilecek bütün şıkları işaretler. Yalnızca anahtardaki şıkkı işaretlediyse soru teste girer. Yeterli soru kalmazsa elenenlerle
   tamamlanır ve sonuç ekranı bunları belirtir. Kayıtlı 200 soruda sağlam soru oranı %73'ten %87'ye çıktı; baştan
   üretilen 20 testte ise kazanç çok daha küçüktü: önce 75, şimdi 79 / 100 ([ölçüm](docs/model-karsilastirma.md)).
5. Ollama kapalıysa `503 AI_UNAVAILABLE` ve kullanıcıya Türkçe mesaj.

Test sorularında doğru cevabın konumu **dengeli dağıtılır** (her 4 soruda A/B/C/D birer kez):
modeller doğru cevabı hep ilk şıkka koyma eğiliminde olduğundan rastgele karıştırma yeterli değildir.

### Otomatik model seçimi

8 GB VRAM'de iki model denendi; ikisinin de güçlü ve zayıf yanları var
([docs/model-karsilastirma.md](docs/model-karsilastirma.md)). Kullanıcıya teknik bir tercih yüklemek yerine
iş akışı soruya göre seçer:

| İş | Model | Neden |
|---|---|---|
| Özet, öneri, genel sohbet | `gemma3:4b` | Türkçesi daha doğal, hızlı |
| Matematik / kod / sayısal soru, formül yoğun nottan test | `qwen2.5:7b` | Akıl yürütme ve yapılandırılmış çıktıda güçlü |

Her sohbet yanıtının altında modelin adı ve **seçilme nedeni** yazar (ör. `qwen2.5:7b · matematiksel ifade`).
Ayarlar → Gelişmiş'ten model elle de seçilebilir.

### Güvenlik

- Şifreler **scrypt** ile tuzlanarak özetlenir; oturum anahtarının veritabanında yalnızca **SHA-256 özeti** tutulur.
- Token Android Keystore destekli **güvenli depoda** saklanır; 401 alındığında oturum kapanır ve giriş ekranına dönülür.
- n8n ve MongoDB varsayılan olarak yalnızca bu bilgisayardan erişilebilir. Gerçek telefon için `N8N_BIND=0.0.0.0` gerekir;
  o zaman n8n arayüzü de ağa açılır, bu yüzden önce sahip hesabını oluşturun.
- Teknik hata ayrıntıları istemciye gönderilmez (`ERROR_DETAILS=true` ile geliştirme sırasında açılabilir).
- `.env` git'e eklenmez; örnek değerler [.env.example](.env.example) dosyasındadır.

### n8n iş akışları koddan üretilir

Workflow JSON'ları elle değil, [tools/n8n-gen](tools/n8n-gen) altındaki Python üreticilerle oluşturulur;
Code düğümlerinin JavaScript'i ayrı dosyalarda durur. Bu sayede her değişiklik **simülatörde 195 senaryoyla** ve
GitHub'da **gerçek n8n ile MongoDB üzerinde** otomatik test edilir (bkz. [Testler](#testler)). Kimlikler addan
türetildiği için kaynak değişmediyse üretilen dosyalar da değişmez.

## Kurulum

### Gereksinimler

- Windows 10/11 + **Docker Desktop** (WSL 2) — Linux/macOS'ta da çalışır
- NVIDIA GPU önerilir (geliştirme: RTX 4060 8 GB VRAM, 32 GB RAM). GPU yoksa aşağıdaki CPU komutunu kullanın; yanıtlar yavaş gelir.
- **Flutter SDK** ve Android Studio (emülatör)

### 1. Backend

```powershell
Copy-Item .env.example .env        # MONGO_PASSWORD ve N8N_ENCRYPTION_KEY değerlerini değiştirin
docker compose up -d               # veritabanı, modeller, n8n ve 7 iş akışı
docker compose logs -f ollama-init # model indirme ilerlemesi (ilk seferde ~8 GB)
```

NVIDIA ekran kartı yoksa:

```powershell
docker compose -f docker-compose.yml -f docker-compose.cpu.yml up -d
```

`n8n-init` servisi MongoDB bağlantısını ve iş akışlarını n8n'e kendisi yükler ve yayınlar; elle içe aktarma gerekmez.
İş akışlarını görmek isterseniz `http://localhost:5678` adresinde bir sahip hesabı oluşturun. n8n açılmazsa nedeni
`docker compose logs n8n-init` ile görülür.

> **Eski sürümden geçiyorsanız:** elle eklediğiniz iş akışları silinmez, yalnızca yayından kaldırılır; yenileri onların yerine
> yayınlanır. n8n sürümü artık sabittir (`N8N_VERSION` ile değiştirilebilir) ve 5678 portu varsayılan olarak ağa kapalıdır.

### 2. Doğrulama

```powershell
powershell -ExecutionPolicy Bypass -File scripts\test-auth.ps1        # kayıt, giriş, çıkış
powershell -ExecutionPolicy Bypass -File scripts\test-chat.ps1        # dersler + soru-cevap
powershell -ExecutionPolicy Bypass -File scripts\test-notes-quiz.ps1  # not → özet → test → öneri
powershell -ExecutionPolicy Bypass -File scripts\test-pdf.ps1         # PDF yükleme (docs/ornek-notlar/turev.pdf)
```

### 3. Mobil uygulama

```powershell
cd mobile
flutter pub get
flutter run                        # Android emülatörü: sunucu adresi 10.0.2.2:5678
```

Gerçek telefonda: n8n'de sahip hesabını oluşturun, `.env` dosyasında `N8N_BIND=0.0.0.0` yapıp `docker compose up -d` çalıştırın,
Windows Güvenlik Duvarı'nda 5678 numaralı TCP portuna izin verin ve uygulamayı
`flutter run --dart-define=API_BASE=http://<bilgisayarın-IP>:5678/webhook` ile başlatın.

## Testler

| Katman | Nasıl | Kapsam |
|---|---|---|
| İş akışı simülatörü | `node tools/n8n-gen/test/run-all.mjs` | 195 senaryo: workflow JSON'ları gerçek Code düğümü koduyla, bellek-içi MongoDB ve sahte Ollama üzerinde çalıştırılır (yetki, sahiplik, yeniden deneme, yedek öneri, dengeli şıklar, otomatik model, geçmiş analizi, silme, PDF) |
| Uçtan uca | `scripts/*.ps1` | 44 kontrol: çalışan sistem üzerinde kayıt, dersler, sohbet, not → özet → test → değerlendirme, PDF ve hata kodları |
| Flutter | `cd mobile && flutter test` | 20 test: HTTP istemcisi (oturum, hata, zaman aşımı), Markdown görüntüleyici, JSON → model dönüşümleri |
| Gerçek modeller | `node tools/n8n-gen/eval/run.mjs` | Model çıktısının doğrulamadan geçme oranı ([sonuçlar](docs/model-karsilastirma.md)) |

İlk üçü her gönderimde GitHub Actions'ta çalışır. Uçtan uca testte n8n ve MongoDB gerçektir, yalnızca dil modeli hazır yanıtlar verir.

## Proje yapısı

```
akilli-asistan/
├── docker-compose.yml        # mongo · ollama · ollama-init · n8n-init · n8n
├── docker-compose.cpu.yml    # ekran kartı olmayan bilgisayarlar için ek
├── mongo/init/01-init.js     # koleksiyonlar, şema doğrulamaları, indeksler
├── n8n/init.sh               # iş akışlarını n8n'e yükler ve yayınlar
├── n8n/workflows/            # 7 workflow (üretilmiş JSON)
├── mobile/                   # Flutter uygulaması
├── scripts/                  # uçtan uca testler
├── tools/n8n-gen/            # workflow üreticileri, Code düğümü JS'leri, simülatör, model ölçümü
└── docs/                     # API, mimari diyagram, model ölçümü, örnek not PDF
```

## Bilinen sınırlamalar

- Yerel geliştirme kurulumudur: HTTP (HTTPS değil), tek makine; üretim için TLS, hız sınırlama ve yedekleme gerekir.
- **Testteki soruların yaklaşık beşte biri hâlâ hatalıdır.** İkinci çözümle üretilen 100 sorunun 79'u sağlamdı ([ölçüm](docs/model-karsilastirma.md)). Yazım kuralları gibi notlarda soruların çoğu hatalıdır. Sonuç ekranı öğrenciyi uyarır. Denenecek ilk şey, ikinci çözüm için daha büyük bir model.
- PDF'ten yalnızca seçilebilir metin okunur; taranmış (resim) PDF'ler için OCR yoktur.

## Hazırlayan

Fatih Aydın, Elektrik-Elektronik Mühendisliği, Dicle Üniversitesi. Lisans: MIT.
