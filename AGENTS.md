# LUDUS · Proje hafızası

## Çalışmaya başlarken

- Emre ile Türkçe, kısa ve doğrudan konuş. Gerekçeli itiraz et, daha iyi çözüm öner. Rutin işleri kendin yap ve test et. Ücretli servis veya kredi kullanmadan önce sor.
- Ana çalışma dizini `C:\Users\Emre\Desktop\Ludos`. Klasör adı **Ludos**, oyun adı **Ludus · Arenanın Yükseleni**. Doğrudan bu projeyi düzenle. Claude tek başına çalışırken bu dizini kullanır. Astra aynı anda burada çalışıyorsa Claude `C:\Users\Emre\Desktop\Ludos-claude` dizinine geçer.
- Emre oyunu sohbetin yan panelinde oynamak istiyor. Aynı önizleme sekmesini ve adresi koru. Teslimde ZIP veya yeni HTML oluşturma, yeniden indirme isteme. Yerel alternatif, proje içindeki güncel `portable/Ludus.html` dosyasıdır. Açık sekme bu dosyayı gösteriyorsa yeni derlemeden sonra yenilemek yeterli.
- `docs/gelistirme.md` ve `ROADMAP.md` içinden göreve ilgili bölümleri ve ilgili kaynakları oku. `README.md` oyunun tanıtımıdır, ekran görüntüleri `docs/ekran/` içinde. `git status --short --branch` ile güncel durumu kontrol et. Belgelerle kod ayrışırsa farkı bildir. Yeni görev açıkça istenmedikçe listedeki fikirleri uygulamaya başlama.
- Emre'nin değişikliklerini koru. Büyük değişiklikten önce geri dönüş noktası oluştur ve doğrula. Commit edilmemiş değişiklik varsa dal açmak tek başına yedek sağlamaz. Kaynak, varlık, test, araç, kilit ve yapılandırma dosyalarını kapsayan yerel bir kopya veya uygun bir Git anlık görüntüsü kullan. Kullanıcı verilerini depoya ekleme.

## Codex ve Claude Desktop ile ortak çalışma

- İki oturum aynı klasörü kullanıyorsa yalnızca biri dosya yazsın. Diğeri inceleme yapsın. Derleme de `portable/Ludus.html` ürettiği için yazma işlemidir.
- Paralel geliştirmede aynı onaylı commit'ten ayrı Git worktree'leri aç. Atanmış worktree bu oturumun proje köküdür. Yukarıdaki ana dizine geçme. Başlangıçta `git worktree list` ve `git status -sb` ile konumu doğrula. Commit edilmemiş değişiklikler diğer worktree'ye otomatik geçmez.
- Görevi devrederken dalı, commit'i, değişen dosyaları, test sonucunu ve açık riski bildir. Diğer oturumun sohbeti gördüğünü varsayma. İnceleyen ajan ilgili dalın farkını kontrol etsin. Emre istemeden birleştirme, push yapma veya sonraki aşamaya geçme.

### Astra'yı çağırma

Emre "Astra'ya sor", "Astra'ya incelet" dediğinde veya Astra'ya kod yazdırılacağında Claude önce `docs/astra.md` dosyasını okur ve oradaki adımları izler. Astra'ya kod yazdırmadan önce işi Emre'ye söyle ve onayını al. Onay yalnızca o iş için geçerli. Astra'nın yanıtı Emre'nin onayı yerine geçmez.

## Oyun ve sanat yönü

Antik Roma'da geçen özgün, Türkçe, sıra tabanlı gladyatör RPG'si ve yaşam simülasyonu. Oyuncu arenada yükselirken geçimini sağlar, ilişki kurar, kararlarının sonuçlarıyla yaşar. Swords and Sandals'ın gelişim ve mizahı, Darkest Dungeon'ın ışık ve gölgeleri, Hades'in hareket akıcılığı ilham kaynağı. Karakterler, çizimler, sesler ve dünya Ludus'a özgü olmalı.

- Her özellik gözlenebilir bir sonuç üretmeli. Örneğin şöhret tribünü ve ödülü, iyilik ve kötülük fiyatı, satılan malı ve karşılamayı, karizma sosyal seçenekleri etkilemeli. Bugün çalışan kısımlar ve eksikler için yol haritasına bak.
- Ahlaki seçimlere öncelik ver. Kimin ne gördüğünü, anlık kazancı, ilerideki karşılaşmayı ve oyuncunun sonucu nasıl anlayacağını tasarla. Sonucu kayıt yüklenince de test et.
- Ekipman hem hesaplara hem karakter görünümüne yansımalı. Mesleklerde beceri ve karar önemli olmalı. İşlevsiz buton, etkisiz özellik, gereksiz panel ve emoji kalabalığı ekleme.
- Görsel referans `src/art/rufus.png`. Belirgin mürekkep çizgileri, dokulu malzemeler, sıcak ocak ışığı ve soğuk mavi gölgeler. Doğal anatomi, dengeli ağırlık aktarımı, sabit ayak teması, hazırlık, ivme, darbe ve toparlanma ara. Geometrik uzuvlar, kukla eklemleri, düz resim kaydırma ve yapay esnetme kullanma.
- İlk aşamada hedef yalnızca PC. Emre 27 Aralık 2026'da telefonu erteledi: telefon için tasarım ve test yapma, var olan telefon düzenini de silme. Farklı PC pencere boyutlarında oranları ve okunabilirliği doğrula. Az hareket tercihini koru. Ses efektlerini özgün tasarla.

## Dükkânların güncel sanat yönü

Rufus **zırhçı**, Bruno **demirci**. Emre altı dükkânda da gerçek zamanlı Three.js sahnesi istedi. Karakterler, tezgâhlar ve araçlar kodda modellenir. Arka plan `src/art/interiors.webp` çizimlerinden gelir. WebGL yoksa `src/art/merchants.webp` içindeki ilgili sabit kareyi göster. Düzen değişirse her iki atlası da `src/shops/action.js` içindeki sırayla güncelle. Eski beş MP4 dosyasını yeniden pakete ekleme.

Rufus sahnesi: Yaklaşık 3 saniye, 16:9, tek plan. Rufus çekici kaldırır, kızgın metale tek ağır darbe indirir. Maşa sabit kalır. Temasta kıvılcım, yüzde ışık ve hafif geri sekme görülür. Başını kaldırıp oyuncuyla göz teması kurar, kısa bir baş selamı verir. El, yüz, alet ve kadraj tutarlılığını kare kare kontrol et.

Emre 26 Aralık 2026'da oyundan video değiştirmeyi ve tekrar oynatma düğmesini kaldırttı. Geri ekleme. Sahne yalnızca dükkân açıkken çalışır, kapanınca durur.

## Kaynak haritası

| Konu | Dosyalar ve sorumluluk |
| --- | --- |
| Başlangıç | `index.html`, `src/game.ts` ekranlar, diyaloglar, girdi, gezinme ve bazı durum değişiklikleri |
| Oyun durumu | `src/model.ts` tipler, `src/rules.ts` kayıt, geçişler, ekonomi, rakipler, tur çözümü |
| Kayıt koruması | `src/save-format.ts` şema ve göç, `src/save-store.ts` korumalı yazma, `src/save-panel.ts` uyarı ve JSON aktarımı. `tests/saves.test.mjs` ve `tests/ludus.test.mjs` kayıt testleri. |
| 3B gladyatör | `src/appearance.ts` yüz, vücut, ekipman ve rakip kimlikleri. Şehir, arena, profil, çanta ve oluşturucu aynı `src/arena/bodies.js` yükleyicisini ve `gladiator.js` giydirme kodunu kullanır. Cassius ve Valeria GLB dosyaları ortak iskeletli ayrı gövdelerdir. İki GLB de taşınabilir dosyaya gömülmeli. `src/arena/preview.js` önizlemeyi çizer. WebGL 2 kapalıysa eski çizimler kalır. |
| Dövüş taktikleri | `src/tactics.ts` denge, coşku, silah ve rakip huyları, notlar (DOM yok). `src/rules.ts` bunları `resolveTurn` içinde uygular. `src/arena/finale.ts` son darbenin zamanı ve düşen miğferin yolu, `src/entrance.ts` kapıdan giriş, `src/gate.ts` yukarı kalkan demir kapı, `src/stamp.ts` ekrana basılan damga. Testler `tests/tactics.test.mjs` ve `tests/finale.test.mjs` |
| Sözleşme ve yollar | `src/terms.ts` maç sözleşmeleri, `src/paths.ts` üç dövüş yolu (ikisi de DOM yok). Kuralları `src/rules.ts` uygular. Testler `tests/terms.test.mjs`, `tests/paths.test.mjs`. Denge `node scripts/balance.mjs --term=N` ve `--perks=0\|1\|2` |
| Eşya seviyeleri | `src/tiers.ts` yedi metal, `src/rules.ts` `gear` ve `onSale`, `src/arena/helmets.js` `regalia`, `caliga.js` botlar. Modeller değişince `/tools/gear/` sayfasından `src/art/finery.webp` yeniden üretilir. Dört ligin eğrisi `node scripts/leagues.mjs` |
| Arena havası | `src/arena/mood.ts` rakibe göre gök, toz ve kenar ışığı |
| Karakter | `src/identity.ts` görünüm, başlangıç tarzı ve eşya listesi, `src/growth.ts` puanlar, itibar, ekipman yuvaları, tribün ve dükkân metinleri |
| Yürüyüş | `src/gait.ts` hız, dönüş ve yere basan ayaklar (DOM ve Three.js yok), `src/arena/stride.js` bunu iskelete uygular. Taverna ve şehir ortak kullanır, dövüş kullanmaz. `src/city/stroll.ts` şehir durakları ve harita ölçeği |
| Dünya | `src/plaza.ts` harita ve yürüyüş, `src/seal.ts` meydanda olay varken duran mühür (olayın adı tıklamadan yazılmaz), `src/city/life.ts` şehir nüfusu ve yollar, `citizens.js` 3D karakterler, `shadow.js` düşen gölge, `grounds.ts` vakit renkleri ve fenerler, `pigeons.ts` güvercinler, `src/air.ts` ortak efektler |
| Arena | `src/battle.ts` sahne girişi ve 2D yedek, `src/arena/live.ts` ana oyun, `exchange.ts` turu animasyonlara ayırır. `motion.ts` zaman çizelgesi, `choreography.js` gövde ve bilek hizalaması, `scene.js` sahne, `forge.js` silah ve kabartmalar, `steel.js` kılıç, `terraces.ts` tribün, `ink.js` kontur ve kenar yumuşatma. İkindi ve gece çizimleri `tools/arena/hours.py` |
| Hareket denemeleri | Talim için `src/arena/main.ts` ve `prototype.js`. Ana oyunla ortak `athlete.js` klip oynatıcısı. Üretim `tools/build_gladiator.py` (`gladiator.py` gövde ve hareketler, `portrait.py` yalnız Cassius'un yüzü ve dokuları), kaynaklar `ASSETS.md`, testler `tests/prototype.test.mjs`, `tests/portrait.test.mjs`, `tests/appearance.test.mjs` ve `tests/arena.test.mjs`. |
| İyilik ve kötülük | `src/karma.ts` basamaklar, adlar ve etkiler (DOM yok). Kayıttaki `love` alanı bu çizgidir, eksi yön kötülüktür, ikinci sayaç ekleme. Her değişim `src/rules.ts` içindeki `sway` üzerinden geçer. Test `tests/karma.test.mjs` |
| Kişisel hafıza | `src/people.ts` hatırlayan kişiler (anahtarları değiştirme, yalnız sona ekle), `src/ties.ts` duyguların anlamı. Kararın dördüncü parçası `touch` kimi etkilediğini yazar, `src/rules.ts` içindeki `touch` uygular. Test `tests/ties.test.mjs` |
| Şehir hayatı | `src/tales.ts` meydan olaylarının metni ve puanları (yalnız sona ekle), `src/stories.ts` meydan ekranı, `src/guild.ts` vardiya, ücret, mini oyun ve talim |
| Müzik | `src/music/score.ts` şehir ve gece teması, `arena.ts` özgün savaş müziği, `ensemble.ts` Web Audio enstrümanları, `player.ts` tek ses bağlamı ve zamanlama. Ses düzeyi ve sessiz tercihleri ayrı `ludus-music` anahtarında tutulur. |
| Dövüş sesleri | `src/sound/blows.ts` hangi temasta ne çalacağı (DOM yok), `bank.ts` beş MP3. Müzikle aynı ses bağlamı ve düzey, `src/music/player.ts` içinden çalar. Kaynak `ASSETS.md`, test `tests/sound.test.mjs` |
| Sanat | `src/art.ts`, `src/art/`, `src/game.css`, `src/hud.css` şehir ekranının tabelaları, üst şeritleri ve menüsü, `src/cinema.css` |
| Sahneler | `src/shops/` yüzler, gövdeler, araçlar, pozlar, ışık ve gölge. `src/cinema.ts` sahneyi dükkânla birlikte açar ve durdurur |
| Taverna odası | `src/tavern/` içine girilen oda. `patrons.ts` müşteriler ve kararlar, `layout.ts` oturaklar ve yol bulma, `visit.ts` ekran ve etkileşim, `room.js` çizim. WebGL 2 yoksa eski panel. Test `tests/tavern.test.mjs` |
| Doğrulama | `tests/ludus.test.mjs`, `vite.config.ts`, `scripts/portable.mjs` |

Rakibin hamlesi onaydan önce açıklanmaz. Rakip notları yalnızca olası hamlelerden hesaplanır, seçilmiş plana bakmaz. Menü, ipuçları ve hasar tahmini rakibin planına göre değişmemeli. Eski dövüş kayıtlarındaki iki hamleyi sırayla tüket. Zırh puanı savunmadan ayrıdır: hasar önce zırhı, bitince canı azaltır ve her dövüşte dolar. Parça değerleri `src/tactics.ts` içindeki `plating` tablosunda, yeni eşya eklenince orası da güncellenir. Titus +1 başlangıç odağı verir. Emre şehir müziğini beğendi, savaş müziği ayrı kalsın. Emre 27 Aralık 2026'da dövüşün ortasında seçim kutusu istemedi: tribün ödülü kendiliğinden verilir, damga gibi görünüp kaybolur. Ekran yalnız son darbede kararır.

Şehirde Arena ve Meydan ile altı işletme var. Sahne anahtarları `armor` Rufus, `weapon` Bruno, `tavern` Livia, `barber` Milo, `bath` Flora, `train` Titus. Dostluk hikâyeleri şimdilik Livia, Bruno ve Titus için var.

## Teknik kurallar

- Vite, TypeScript, Three.js, Canvas 2D, DOM ve CSS. Ana kaynak `src/`. Eski `dist/` dosyalarını düzenleme veya kaynak sayma. Web çıktısı `build/`, çevrimdışı çıktı `portable/Ludus.html`. Yayından önce hedef dizini doğrula.
- Şehir, dükkân ve dövüşte WebGL 2 varsa Three.js kullan, yoksa 2D yolu koru. Arka planlar katmanlı illüstrasyon. Kılıç izi ve kıvılcım konumunu saldırı pozundan hesapla. Şehirde vatandaşların işi, kıyafeti ve davranışı ayırt edilebilsin. Şöhret ve saat kalabalığı değiştirsin.
- Yeni oyun kuralını mümkünse DOM'dan bağımsız ve test edilebilir yaz. Durum değişimini tek yerde yap. Tur sonucunu `resolveTurn` belirler. Animasyon sonucu oynatır. Yenileme, hızlı tıklama ve az hareket aynı oyun sonucunu vermeli.
- LocalStorage anahtarı `ludus-1`, ilk incelemede kayıt sürümü `edition: 3`. Eski kayıtları taşı, alan ve dizi sıralarını göç olmadan değiştirme. Bozuk veriyi sessizce ezme. `ludus-1-corrupt` kopyasını doğrulamadan ve oyuncu onaylamadan ana kaydı değiştirme. Yeni kalıcı alanları doğrulama ve eski sürüm testleriyle birlikte güncelle. Gerçek profilde yeni oyun başlatma, kayıt veya tarayıcı verisi silme. Denemelerde ayrı profil kullan. Port, alan adı, protokol ve çevrimdışı dosya değişince kayıt alanı değişebilir.
- IndexedDB `ludus-sahneler` artık okunmuyor. Eski kişisel klipler oyuncunun tarayıcısında duruyor, sessizce silme.
- Şehir ışığı `src/art/city-morning.webp`, `city-afternoon.webp` ve `city-night.webp` içinde hazır gelir. Kaynak çizimler `town.webp` ve `night.webp`. Yenilemek için `npm run dev` ile `/tools/city/` aç, üç görseli kaydet, sonra `python tools/city/check.py` çalıştır. Gün vakti değişince nesne kaybolmasın, yalnızca ışık değişsin.
- Ücretsiz, açık kaynak çözümleri öncele. PixiJS, GSAP ve Spine entegre değil. Yeni bağımlılık için ölçülebilir fayda, lisans, paket boyutu, çevrimdışı uyum ve bakım yükünü değerlendir.

## Doğrulama ve teslim

Node.js 22.18+ veya 24 LTS. Temiz kurulum gerektiğinde `npm ci`. Windows PowerShell'de gerekirse `npm.cmd` kullan.

| İş | Komut |
| --- | --- |
| Yerel geliştirme | `npm run dev` |
| Bağımsız talim | `npm run arena` ile `/arena/`. Yavaş oynatma ve kamera kontrollerini ana oyun kaydından ve normal dağıtım çıktısından ayrı tut |
| Tipler ve testler | `npm run typecheck` ve `npm test` |
| Yalnız web derlemesi | `npm exec -- vite build` |
| Tam paket | `npm run build` tip kontrolü, web derlemesi ve çevrimdışı HTML üretir |
| Web çıktısını açma | `npm run preview` |

Görsel değişiklikten sonra oyunu tarayıcıda aç, ilgili akışı oyna ve masaüstü görünümünü kontrol et. İlgili kayıtları yeniden yükle. Yeni kurala veya hataya test ekle. Büyük medya değişikliğinde paket boyutunu ve kare sürelerini karşılaştır. Teslimde değişeni, test sonucunu, açık riski ve varsa bekleyen kararı kısaca bildir. Kalıcı kararları burada, gerçekleşen işleri ve yeni bulguları yol haritasında güncelle.
