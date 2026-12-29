# Değerlendirme kriterleri

Proje bir staj case study'si olarak başladı. Case dokümanındaki puanlama ve bu depodaki karşılığı:

| Kriter | Puan | Bu projede |
|---|---|---|
| Flutter arayüzü ve kullanıcı deneyimi | 15 | 11 ekran, her ekranda yükleniyor / hata / boş durumları, Markdown sohbet, koyu mod, özgün ikon |
| Flutter – n8n API entegrasyonu | 15 | Tek tipli API istemcisi, ortak JSON zarfı, Türkçe hata mesajları, yapay zekâ çağrılarında uzun zaman aşımı, 401'de otomatik çıkış |
| n8n workflow geliştirme | 20 | 7 workflow, 18 uç nokta; her durum için ayrı ve açık durum kodu; koddan üretim, simülatör ve gerçek n8n testi |
| Ollama entegrasyonu ve prompt tasarımı | 20 | JSON şeması, doğrulama + 3 deneme, Türkçe denetimi, otomatik model seçimi, geçmişe dayalı öneri |
| Docker ve Docker Compose | 15 | Tek komutla kurulum (iş akışları dahil), sağlık kontrolleri, GPU / CPU seçeneği, otomatik model indirme, MongoDB başlangıç betiği |
| Hata yönetimi ve veri işleme | 10 | Şema doğrulaması (veritabanı + kod), 400/401/404/409/422/502/503 ayrımı, yedek öneri, sahiplik kontrolleri |
| Dokümantasyon ve sunum | 5 | README, API sözleşmesi, mimari diyagram, model ölçümü, demo videosu |

Zorunlu iş akışları: soru-cevap (`/chat/send`), not özetleme (`/notes/summarize`), test oluşturma (`/quizzes/generate`)
ve performans değerlendirme (`/quizzes/submit`). Bonus listesinden eklenenler: sohbet geçmişi, istatistikler, kullanıcı
hesapları, model seçimi ve PDF yükleme. Haftalık çalışma programı eklenmedi.
