# Mobil uygulama

Akıllı Ders ve Soru Asistanı'nın Flutter arayüzü. Yalnızca n8n webhook'larıyla konuşur; uç noktalar
[docs/API.md](../docs/API.md) dosyasındadır.

```bash
flutter pub get
flutter run                 # Android emülatörü (10.0.2.2:5678) ya da -d chrome (localhost:5678)
flutter run --dart-define=API_BASE=http://<bilgisayarın-IP>:5678/webhook   # gerçek telefon
flutter analyze && flutter test
```

| Klasör | İçerik |
|---|---|
| `lib/api` | HTTP istemcisi (yanıt zarfı, zaman aşımı, oturum kapanması), uç noktalar, veri modelleri |
| `lib/state` | Oturum ve ayarlar (`provider`) |
| `lib/screens` | 11 ekran |
| `lib/widgets` | Paketsiz Markdown görüntüleyici, yükleniyor / hata / boş durumları, onaylı silme |
| `test` | İstemci (sahte sunucuyla), Markdown ve model testleri |
