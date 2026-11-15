import 'package:flutter/foundation.dart' show kIsWeb;

/// Uygulama ayarları.
///
/// Sunucu adresi platforma göre otomatik seçilir:
///   - Tarayıcı (flutter run -d chrome): http://localhost:5678/webhook
///   - Android emülatörü: http://10.0.2.2:5678/webhook (10.0.2.2 = bilgisayarın localhost'u)
/// Gerçek telefon vb. için derleme sırasında değiştirilebilir:
///   flutter run --dart-define=API_BASE=http://192.168.1.20:5678/webhook
class AppConfig {
  static const String _override = String.fromEnvironment('API_BASE');

  static String get apiBase {
    if (_override.isNotEmpty) return _override;
    return kIsWeb ? 'http://localhost:5678/webhook' : 'http://10.0.2.2:5678/webhook';
  }

  /// Ayarlar ekranında seçilebilecek modeller (ilk eleman = sunucu varsayılanı).
  static const List<String> models = ['gemma3:4b', 'qwen2.5:7b'];
}
