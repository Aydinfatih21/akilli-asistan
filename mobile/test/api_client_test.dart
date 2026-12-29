import 'dart:async';
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'package:akilli_asistan/api/api_client.dart';

/// Sunucuya hiç bağlanmadan, sahte yanıtlarla HTTP istemcisinin kurallarını doğrular.
void main() {
  http.Response json(Object body, int status) =>
      http.Response.bytes(utf8.encode(jsonEncode(body)), status, headers: {'content-type': 'application/json'});

  ApiClient client(FutureOr<http.Response> Function(http.Request) handler) =>
      ApiClient(baseUrl: 'http://sunucu/webhook', httpClient: MockClient((r) async => handler(r)));

  Future<ApiException> errorOf(ApiClient c, {Duration timeout = ApiClient.normalTimeout}) async {
    try {
      await c.post('courses/list', timeout: timeout);
    } on ApiException catch (e) {
      return e;
    }
    fail('hata bekleniyordu');
  }

  test('istek JSON gövdesi ve oturum anahtarıyla gider, Türkçe yanıt doğru çözülür', () async {
    late http.Request sent;
    final c = client((r) {
      sent = r;
      return json({'ok': true, 'data': {'course': {'name': 'Işık ve Gölge'}}}, 201);
    })
      ..token = 'abc';
    final data = await c.post('courses/create', body: {'name': 'Işık'});
    expect(sent.method, 'POST');
    expect(sent.url.toString(), 'http://sunucu/webhook/courses/create');
    expect(sent.headers['Authorization'], 'Bearer abc');
    expect(jsonDecode(utf8.decode(sent.bodyBytes)), {'name': 'Işık'});
    expect((data['course'] as Map)['name'], 'Işık ve Gölge');
  });

  test('geçersiz oturum bildirilir, yanlış şifre bildirilmez', () async {
    var signedOut = 0;
    var code = 'INVALID_CREDENTIALS';
    final c = client((_) => json({'ok': false, 'error': {'code': code, 'message': 'Mesaj'}}, 401))
      ..onUnauthorized = () => signedOut++;
    expect((await errorOf(c)).message, 'Mesaj');
    expect(signedOut, 0);
    code = 'UNAUTHORIZED';
    expect((await errorOf(c)).isUnauthorized, isTrue);
    expect(signedOut, 1);
  });

  test('yayınlanmamış iş akışı anlaşılır bir mesaj verir', () async {
    final e = await errorOf(client((_) => json({'code': 404, 'message': 'not registered'}, 404)));
    expect(e.code, 'ENDPOINT_NOT_FOUND');
    expect(e.message, contains('etkin değil'));
    expect(e.detail, 'not registered');
  });

  test('JSON olmayan yanıt ve bağlantı hatası', () async {
    expect((await errorOf(client((_) => http.Response('<html>', 502)))).code, 'BAD_RESPONSE');
    expect((await errorOf(client((_) => throw http.ClientException('kapalı')))).code, 'NETWORK');
  });

  test('zaman aşımı', () async {
    final c = client((_) => Completer<http.Response>().future);
    expect((await errorOf(c, timeout: const Duration(milliseconds: 20))).code, 'TIMEOUT');
  });

  test('dosya "file" alanında ve adıyla yüklenir', () async {
    late String body;
    final c = client((r) {
      body = utf8.decode(r.bodyBytes, allowMalformed: true);
      return json({'ok': true, 'data': {'text': 'metin'}}, 200);
    });
    expect(await c.upload('notes/extract-pdf', bytes: utf8.encode('%PDF'), fileName: 'not.pdf'), {'text': 'metin'});
    expect(body, contains('name="file"'));
    expect(body, contains('filename="not.pdf"'));
  });
}
