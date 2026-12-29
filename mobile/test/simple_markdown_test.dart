import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:akilli_asistan/widgets/simple_markdown.dart';

void main() {
  Future<List<String>> show(WidgetTester tester, String text) async {
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: SingleChildScrollView(child: SimpleMarkdown(text)))));
    return [
      for (final t in tester.widgetList<Text>(find.byType(Text))) t.data ?? t.textSpan!.toPlainText(),
    ];
  }

  testWidgets('kod bloğunda girinti ve yıldızlar korunur', (tester) async {
    final shown = await show(tester, 'Örnek:\n```python\nfor x in xs:\n    print(x * 2)\n```\nBitti.');
    expect(shown, ['Örnek:', 'for x in xs:\n    print(x * 2)', 'Bitti.']);
  });

  testWidgets('kapanmamış kod bloğu da gösterilir', (tester) async {
    expect(await show(tester, '```\na = 1'), ['a = 1']);
  });

  testWidgets('başlık, madde ve numara', (tester) async {
    expect(await show(tester, '## Türev\n- ilk\n2. ikinci'), ['Türev', '•', 'ilk', '2.', 'ikinci']);
  });

  testWidgets('kalın, italik ve kod işaretleri görünmez', (tester) async {
    expect(await show(tester, '**Zincir** *kuralı* `f(x)`'), ['Zincir kuralı f(x)']);
  });

  testWidgets('çarpma işareti italik sanılmaz', (tester) async {
    expect(await show(tester, '2*3*4 = 24'), ['2*3*4 = 24']);
    expect(await show(tester, 'a*b*c'), ['a*b*c']);
  });
}
