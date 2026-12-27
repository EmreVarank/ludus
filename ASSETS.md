# Ludus · Varlık kaynakları ve lisansları

## Aşama 1 · Kayıt koruması

Yeni görsel, ses, model, yazı tipi veya üçüncü taraf varlığı eklenmedi. Kayıt ekranları oyunun mevcut arayüz stillerini kullanıyor. Bu bölüm önceki sürümlerdeki varlıkların lisans incelemesini kapsamıyor.

## Aşama 3 · Talim gladyatörü

`arena/cassius.glb` aşağıdaki girdilerden Blender içinde üretilir. Depoya kaynak paketler, eklenti kodu veya Blender kurulumu eklenmez.

| Parça | Kaynak | Lisans ve işlem |
| --- | --- | --- |
| Gövde, hedef şekiller, game_engine iskeleti ve ağırlıklar | MakeHuman Community, [MPFB2 sabit sürüm](https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc) | [MakeHuman temel varlıkları ve çıktı](https://static.makehumancommunity.org/mpfb/faq/can_i_sell_models.html) CC0 1.0. GPL kapsamındaki eklenti yalnızca üretim aracı. Gövde sadeleştirildi, ağırlıklar aktarıldı. |
| Altı hareketin kaynak pozları | Quaternius, [Universal Animation Library, Standard](https://quaternius.com/packs/universalanimationlibrary.html), [OpenGameArt dağıtımı](https://opengameart.org/content/universal-animation-library), `Godot/AnimationLibrary_Godot_Standard.glb` | Paket içindeki License.txt uyarınca [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Blender'da gövde ve baş dönüşleri ile kalça hareketi uyarlandı. Kollar, bacaklar ve temas zamanlaması yeniden işlendi. |
| Cassius'un yüzü, ten rengi, kabartma haritası ve tunik kıvrımları | Ludus için `tools/portrait.py`. Başlangıç noktası yukarıdaki sabit MPFB2 sürümünün MakeHuman şekil hedefleri, harita Blender Cycles ile pişirildi | CC0 1.0 |
| Gladyatör donanımı, yüzey dokusu ve uyarlanmış hareketler | Ludus için `tools/gladiator.py` ile oluşturuldu | Bu prototipte üretilen yeni model parçaları ve GLB çıktısı CC0 1.0. Bu kapsam oyunun önceki çizimlerine ve koduna uygulanmaz. |

Hareket eşlemesi sırasıyla Idle → Sword_Idle, Quick → Punch_Jab (ayna ve kılıç uzanışı), Heavy → Sword_Attack, Block → Push_Loop (kalkan tutuşu), Hit → Hit_Chest, Fall → Death01. Betik arşivlerin SHA-256 değerlerini doğrular.

## Aşama 4 · Ana oyunun karakterleri

| Varlık | Kaynak ve kullanım | Lisans |
| --- | --- | --- |
| `arena/cassius.glb` ve `arena/valeria.glb` | Yukarıdaki sabit MPFB2 sürümünün MakeHuman temel ağı, şekil hedefleri ve oyun iskeleti. İkinci gövde ayrı kadın şekil hedefleri ile üretildi, ortak iskelete oturtuldu. Altı dövüş hareketi aynı Quaternius kaynağından. | CC0 1.0, işlenmiş modeller depoda ve çevrimdışı HTML'de yeniden dağıtılabilir. |
| Display, Walk | Ludus için `tools/gladiator.py` içinde yazılmış pozlar ve ters kinematik. İki GLB içine gömülü. | CC0 1.0 |
| Saç tutamları, sakal, yüz boyası, pelerin, kanat ve bilek süsü | Ludus için `src/arena/locks.js`, `features.js` ve `gladiator.js` içinde oluşturulan yeni görsel öğeler. | Yeni görsel öğeler CC0 1.0. Önceden var olan kodun ve görsellerin lisansı değişmez. |
| Göz küreleri, yün atkı, göğüs kayışları ve madalyonlar | Ludus için `src/arena/eyes.js` ve `src/arena/garment.js` ile çalışma anında, gövde yüzeyinden üretilir. Dış varlık yok. | Üretilen görsel öğeler CC0 1.0. |
| Katmanlı saç, örgü, topuz, sakal dokusu, göz ve mimikler | Ludus için `src/arena/locks.js`, `src/arena/features.js` ve `src/arena/expression.js` ile çalışma anında üretilir. | Üretilen görsel öğeler CC0 1.0. |

Kılıç çeşitleri ve aslan kabartması oyunun mevcut `src/arena/forge.js` dosyasından yeni iskelete uyarlandı. Dışarıdan başka doku, ses veya model alınmadı.

## Yazı tipi

Şehir tabelalarındaki `src/art/cinzel.woff2`, Cinzel yazı tipinin (500–900 arası kalınlık) Türkçe harfler, rakamlar ve noktalamayla sınırlı hâlidir. Arenanın bütün yazıları da bunu kullanır. 27 Aralık 2026'da Google Fonts'tan alındı. SIL Open Font License 1.1 ticari kullanıma ve oyuna gömmeye izin verir. Lisans metni `src/art/cinzel-OFL.txt`.

## Dövüş sesleri

`src/sound/` içindeki beş MP3, 27 Aralık 2026'da Emre'nin hesabıyla ElevenLabs `eleven_text_to_sound_v3` modeliyle üretildi. Emre her tür için üç seçenekten birini seçti. Baştaki ve sondaki boşluk kırpıldı, 48 kHz WAV dosyaları 160 kbit/s MP3'e çevrildi. Vuruş her dosyada yaklaşık 10 milisaniyede başlar, erkek sesinde 3.

| Dosya | İstenen ses |
| --- | --- |
| `kilic.mp3` | İki çelik kılıcın bir kez sertçe tokuşması |
| `kalkan.mp3` | Tunç kenarlı, deri kaplı ahşap kalkana kılıç darbesi |
| `isabet.mp3` | Deri giysili bedene ağır darbe |
| `erkek.mp3` | Erkek gladyatörün acıyla bağırması |
| `kadin.mp3` | Kadın gladyatörün acıyla bağırması |

Ticari kullanım ücretli plan ister. [ElevenLabs koşulları](https://elevenlabs.io/sound-effects-terms) sesleri oyunun parçası olarak kullanmaya izin verir, tek başına ses dosyası olarak paylaşmayı yasaklar. Dosyaların depodaki yeri yayından önce yeniden değerlendirilecek.
