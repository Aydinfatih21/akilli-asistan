// Ölçümde kullanılan ders notları ve sorular. Hepsi bu proje için yazıldı.
export const notes = [
  ['Türev kuralları', `Türev, bir fonksiyonun belirli bir noktadaki anlık değişim hızını verir. Geometrik olarak, fonksiyonun grafiğine o noktada çizilen teğetin eğimidir. Sabit bir sayının türevi sıfırdır. Kuvvet kuralına göre f(x) = x^n ise f'(x) = n·x^(n-1) olur. Toplamın türevi, türevlerin toplamına eşittir.

Çarpım kuralı (f·g)' = f'·g + f·g' biçimindedir. Bölüm kuralı ise (f/g)' = (f'·g - f·g') / g^2 biçimindedir. Zincir kuralı bileşke fonksiyonlarda kullanılır: (f(g(x)))' = f'(g(x))·g'(x). Örneğin (3x+1)^2 fonksiyonunun türevi 2·(3x+1)·3 = 6·(3x+1) olur.

Türevin sıfır olduğu noktalar yerel maksimum ya da yerel minimum için adaydır. Türev bir aralıkta pozitifse fonksiyon o aralıkta artandır, negatifse azalandır.`],
  ['Ohm ve Kirchhoff yasaları', `Ohm yasasına göre bir direncin uçlarındaki gerilim, direnç ile üzerinden geçen akımın çarpımına eşittir: V = I·R. Gerilimin birimi volt, akımın birimi amper, direncin birimi ohm'dur.

Seri bağlı dirençlerden aynı akım geçer ve eşdeğer direnç, dirençlerin toplamıdır. Paralel bağlı dirençlerin uçlarında aynı gerilim bulunur. Paralel bağlı iki adet 10 ohm'luk direncin eşdeğeri 5 ohm'dur.

Kirchhoff'un akım yasasına göre bir düğüme giren akımların toplamı, düğümden çıkan akımların toplamına eşittir. Kirchhoff'un gerilim yasasına göre kapalı bir çevredeki gerilimlerin cebirsel toplamı sıfırdır. Bir direncin harcadığı güç P = V·I ya da P = I^2·R ile hesaplanır.`],
  ['Fotosentez', `Fotosentez; bitkilerin, alglerin ve bazı bakterilerin ışık enerjisini kimyasal enerjiye dönüştürdüğü olaydır. Bitkilerde kloroplastta gerçekleşir. Işığı soğuran temel pigment klorofildir. Klorofil kırmızı ve mavi ışığı güçlü biçimde soğurur, yeşil ışığın büyük bölümünü yansıtır.

Olay iki evrede incelenir. Işığa bağımlı tepkimeler tilakoit zarda gerçekleşir: su parçalanır, oksijen açığa çıkar, ATP ve NADPH üretilir. Calvin döngüsü ise stromada gerçekleşir: karbondioksit, ATP ve NADPH kullanılarak şekere dönüştürülür. Açığa çıkan oksijenin kaynağı karbondioksit değil, sudur.

Fotosentez hızını ışık şiddeti, karbondioksit derişimi, sıcaklık ve su miktarı etkiler.`],
  ['Mitoz ve mayoz', `Mitozda bir hücreden, kromozom sayısı ana hücreyle aynı olan iki hücre oluşur. Mitoz; büyümeyi, yaraların onarılmasını ve tek hücrelilerde çoğalmayı sağlar. Evreleri sırasıyla profaz, metafaz, anafaz ve telofazdır. Metafazda kromozomlar hücrenin ortasına dizilir, anafazda kardeş kromatitler zıt kutuplara çekilir.

Mayozda ise bir hücreden, kromozom sayısı yarıya inmiş dört hücre oluşur. Mayoz üreme ana hücrelerinde görülür. Birinci profazda homolog kromozomlar arasında parça değişimi (krossing over) olabilir ve bu olay genetik çeşitliliği artırır. İnsanda vücut hücreleri 46, üreme hücreleri 23 kromozom taşır.`],
  ['Süreçler ve iş parçacıkları', `Süreç, çalışmakta olan bir programdır ve kendi adres alanına sahiptir. İş parçacığı ise bir sürecin içindeki yürütme birimidir. Aynı sürecin iş parçacıkları belleği ve açık dosyaları paylaşır, ancak her birinin kendi yığını ve program sayacı vardır. Bu nedenle iş parçacıkları arasında geçiş yapmak, süreçler arasında geçiş yapmaktan genellikle daha ucuzdur.

Kilitlenme (deadlock) dört koşul birlikte sağlandığında oluşabilir: karşılıklı dışlama, tut ve bekle, kaynağın zorla geri alınamaması ve döngüsel bekleme. Bu koşullardan biri engellenirse kilitlenme önlenir.

Round Robin zamanlamasında her süreç sırayla sabit bir zaman dilimi kadar çalışır. Zaman dilimi çok kısa seçilirse geçiş maliyeti artar, çok uzun seçilirse yöntem ilk gelen ilk çalışır yöntemine yaklaşır.`],
  ['SQL sorguları', `INNER JOIN yalnızca iki tabloda da eşleşen satırları getirir. LEFT JOIN soldaki tablonun bütün satırlarını getirir; sağdaki tabloda karşılığı olmayan satırlarda o tablonun sütunları NULL olur.

WHERE satırları gruplamadan önce süzer, HAVING ise grupları gruplamadan sonra süzer. COUNT(*) bütün satırları sayar, COUNT(sütun) ise yalnızca o sütunda NULL olmayan değerleri sayar.

Birincil anahtar her satırı benzersiz biçimde tanımlar ve NULL olamaz. Yabancı anahtar, başka bir tablodaki anahtara başvurur ve tablolar arasındaki ilişkiyi korur. İndeks okuma sorgularını hızlandırır, ancak ekleme ve güncelleme işlemlerini yavaşlatabilir.`],
  ['Koşullu olasılık ve Bayes teoremi', `B olayının gerçekleştiği bilindiğinde A olayının olasılığı P(A|B) = P(A ve B) / P(B) ile bulunur. A ve B bağımsızsa P(A ve B) = P(A)·P(B) olur; bu durumda P(A|B) = P(A) olur.

Bayes teoremi P(A|B) = P(B|A)·P(A) / P(B) biçimindedir. Örnek: Bir hastalığın görülme sıklığı yüzde 1 olsun. Test, hasta kişilerde yüzde 90 olasılıkla pozitif çıksın. Sağlıklı kişilerde yanlış pozitif oranı yüzde 9 olsun. Testi pozitif çıkan bir kişinin gerçekten hasta olma olasılığı 0,009 / (0,009 + 0,0891) hesabıyla yaklaşık yüzde 9'dur.

Bu sonuç, hastalık nadir olduğunda pozitif bir testin tek başına yeterli olmadığını gösterir.`],
  ['Osmanlı yenileşme hareketleri', `Tanzimat Fermanı 3 Kasım 1839'da Gülhane Parkı'nda Mustafa Reşit Paşa tarafından okundu. Bu sırada padişah Abdülmecid'di. Ferman; can, mal ve namus güvenliğini, verginin gelire göre alınmasını, askerliğin belirli bir süreyle yapılmasını ve kimsenin yargılanmadan cezalandırılmamasını öngörüyordu.

Islahat Fermanı 1856'da ilan edildi ve özellikle gayrimüslimlerin haklarını genişletti. Birinci Meşrutiyet, 1876'da ilk anayasa olan Kanun-i Esasi'nin ilan edilmesiyle başladı. Bu dönemde padişah II. Abdülhamid'di. Meclis-i Mebusan 1877'de açıldı ve 1878'de tatil edildi. İkinci Meşrutiyet 1908'de ilan edildi.`],
  ['Arz ve talep', `Talep yasasına göre diğer koşullar aynı kalırken bir malın fiyatı artarsa talep edilen miktar azalır. Arz yasasına göre ise fiyat artarsa arz edilen miktar artar. İki eğrinin kesiştiği noktada denge fiyatı oluşur. Fiyat dengenin üzerindeyse arz fazlası, altındaysa talep fazlası ortaya çıkar.

Malın kendi fiyatı değişirse eğri üzerinde hareket olur. Gelir, zevkler ya da ilgili malların fiyatı değişirse talep eğrisi kayar. İkame mallarda birinin fiyatı artınca diğerine olan talep artar; çay ve kahve buna örnektir. Tamamlayıcı mallarda birinin fiyatı artınca diğerine olan talep azalır; yazıcı ve kartuş buna örnektir.

Talebin fiyat esnekliği, miktardaki yüzde değişimin fiyattaki yüzde değişime oranıdır. Mutlak değeri 1'den büyükse talep esnektir.`],
  ['Yazım kuralları: de, ki, mi', `Bağlaç olan "de" ayrı yazılır ve cümleden çıkarıldığında cümlenin yapısı bozulmaz: "Ben de geldim." Bulunma durumu eki "-de" ise bitişik yazılır: "Kitap çantada."

Bağlaç olan "ki" ayrı yazılır: "Duydum ki gitmişsin." Sıfat yapan "-ki" ile ilgi zamiri olan "-ki" bitişik yazılır: "evdeki hesap", "seninki". Belki, çünkü, sanki, oysaki, mademki, hâlbuki ve illaki sözcükleri kalıplaşmıştır ve bitişik yazılır.

Soru eki "mi" her zaman ayrı yazılır, kendisinden sonra gelen ekler ona bitişik yazılır: "Geliyor musun?" Bu ek, ünlü uyumuna göre mı, mi, mu ya da mü biçimini alır. "Şey" sözcüğü de her zaman ayrı yazılır: "her şey", "bir şey".`],
];

export const questions = [
  'Flutter nedir? İki cümleyle açıkla.',
  'Zincir kuralını bir örnekle anlat.',
  "Python'da bir listeyi ters çevirmenin iki yolunu göster.",
  'Enflasyon neden olur?',
  'Osmoz ile difüzyon arasındaki fark nedir?',
  "Fransız İhtilali'nin nedenleri nelerdir?",
  'Ohm yasasını günlük hayattan bir örnekle açıkla.',
  'Stateless ve stateful widget farkı nedir?',
  'Bir sunum hazırlarken nelere dikkat etmeliyim?',
  'Olasılıkta bağımsız olay ne demektir?',
];
