# Ludus · Arenanın Yükseleni

Türkçe, sıra tabanlı bir gladyatör oyunu. Vite, TypeScript, Three.js ve Canvas 2D kullanır. Sunucu hesabı, API anahtarı veya ücretli animasyon lisansı gerekmez.

## Çalıştırma

Node.js 22.18+ veya 24 LTS kullanın. Proje dizininde sırayla çalıştırın.

```sh
npm ci
npm run dev
```

Terminalin verdiği yerel adresi açın. Geliştirme sunucusu ile çevrimdışı dosya farklı tarayıcı kayıt alanları kullanabilir.

## Müzik

[Avluda Akşam](arena/Avluda-Aksam.mp3) ilk tıklama veya tuşla başlar. **Ayarlar → Müzik** üzerinden sesi ayarlayın. **M** müziği kapatır veya önceki ses düzeyine döndürür. Sekme arka plana geçince müzik durur.

Oyun temayı Web Audio ile çevrimdışı çalar. Gece vurmalılar hafifler. Arenada **Kum ve Tunç** başlar. Boru ve davulların öne çıktığı 67 saniyelik bu beste tur değiştiğinde kesilmez. Dövüş sonunda şehir teması sonraki ölçüden devam eder. Bağlantıdaki MP3 gündüz düzenlemesini dinlemek içindir.

## Şehir ve dövüş

[Kısa oynanış videosu](arena/ludus.mp4) şehirden ilk düelloya geçişi gösterir. Ana oyunda 3D karakterler WebGL 2 destekli tarayıcılarda kendiliğinden açılır. Destek yoksa oyun 2D çizimle sürer. Ayarlardaki az hareket seçeneği ve sistemin hareket azaltma tercihi animasyonları sınırlar.

Gündüz meydandan geçerken güvercinlere yaklaşın. Gece sokaklar tenhalaşır. Şöhret arttıkça çarşıya daha çok yaya gelir ve tribün dolar. Rakibin hamlesi seçimden sonra belli olur. Tuşlarda temel hasar gösterilir. **Savuştur** ağır saldırıya denk gelirse karşılık verirsiniz. Titus ile dostluk +1 başlangıç odağı verir.

**Gladyatör → Görünümü düzenle** ile mevcut karakterin yüzünü, saçını, sakalını, tenini, boyunu ve vücut yapısını değiştirin. Sınıf ve puanlar korunur. **Çanta** ve **Gladyatör** ekranında karakteri sürükleyin veya oklarla döndürün. Yüz düzenleme sırasında miğfer önizlemede gizlenir. WebGL 2 kapalıyken eski çizimler kullanılır ve ayrıntılı görünüm seçenekleri bu çizimlere yansımaz.

## 3D talim arenası

`npm run arena` geliştirme sunucusunu açar ve tarayıcıyı `/arena/` adresine yönlendirir. Sunucu açıksa mevcut yerel adresin sonuna `/arena/` ekleyin. WebGL 2 gerekir. Kısa sessiz kayıt [talim.mp4](arena/talim.mp4) dosyasında.

Cassius ve Niko ile üç hareketi inceleyebilirsiniz. **1** hızlı vuruş, **2** ağır darbe, **3** savuşturma ve karşılık. Oynat düğmesiyle duraklatın, sürgüyle istediğiniz ana gidin. Hız düğmesi 1×, 0,5× ve 0,25× arasında geçiş yapar. Kamera düğmesiyle açı seçin veya sahneyi yatay sürükleyin.

Talim ekranı ana oyunla aynı modelleri ve hareketleri kullanır. Kayıt, hasar, ödül veya karakter gelişimi içermez. Talim kontrolleri normal web derlemesine ve taşınabilir sürüme girmez.

## Test ve dağıtım

```sh
npm test
npm run build
npm run preview
```

- `npm run typecheck` TypeScript denetimini yapar.
- `build/` web sunucusuna konulabilen Vite çıktısıdır. Klasörün içeriğini birlikte taşıyın.
- `portable/Ludus.html` görselleri ve 3D sahneleri içinde taşıyan tek dosyalık çevrimdışı sürümdür. Güncel Chrome veya Edge ile açın.
- Oyun tarayıcının yerel kayıt alanında `ludus-1` anahtarını korur. Önceki oyunu sürdürmek için aynı tarayıcı profilini ve aynı dosya konumunu kullanın. Tarayıcı verilerini temizlemek kayıtları siler.

## Kayıtları taşıma ve kurtarma

- **Ayarlar → Dışa aktar** ile mevcut gladyatörü JSON dosyasına kaydedin. Müzik ayarları ve kişisel dükkân videoları ayrı tutulur.
- **Ayarlar → İçe aktar** veya ilk ekrandaki **Yedekten yükle** ile dosyayı seçin. En fazla 1 MB kabul edilir. İsim, gün, seviye ve altını kontrol edin. **Yedeği yükle** mevcut kaydın yerini alır. İptal ve geçersiz dosya kaydı değiştirmez.
- Oyun kaydı okuyamazsa otomatik yazmayı durdurur. Bozuk metnin ayrı kopyasını aynı tarayıcıda `ludus-1-corrupt` anahtarında tutar. Farklı bir kopya varsa sayılı bir anahtar kullanır. **Ham kaydı indir** bozuk veriyi olduğu gibi saklar. Onarım yapmaz.
- Tarayıcı depolamayı engellerse veya alan dolarsa uyarıyı dikkate alın. Ayrılmadan önce ilerlemenizi dışa aktarın. Tarayıcı verilerini temizlemek yerel yedekleri de siler.

## Dükkânlar

[Altı sahneyi birlikte izle](arena/dukkanlar.mp4). Taverna, berber, hamam, talim alanı, demirci ve zırhçıda üç saniyelik girişler gerçek zamanlı oynar. Karakterler ve araçlar üç boyutlu, mekânların arka planları çizimdir. Dairesel okla hareketi tekrarlayabilirsiniz. Az hareket modunda tek poz çizilir. WebGL 2 kapalıysa oyun aynı sahnelerin kayıtlı karelerini gösterir.

### İsteğe bağlı kişisel video

Daha önce kaydettiğiniz klip o dükkânda önceliklidir. **İlk sahneye dön** kaydettiğiniz klibi siler ve yerleşik sahneyi açar. Rufus’un özgün çizimi `src/art/rufus.png` dosyasındadır.

1. Zırhçıya girin ve **Sahneyi düzenle** bölümünü açın. **Görseli indir** ile başlangıç karesini alın. **Komutu kopyala** ile sahne yönergesini kopyalayın.
2. [Google Flow](https://labs.google/fx/tools/flow) veya tercih ettiğiniz bir üretim aracında yatay görüntüyü ilk kare olarak verin. Komutu yapıştırın. Çekicin ağırlığını, örse temas anını ve elin çekici kavrayışını kontrol edin.
3. MP4 (H.264) veya WebM olarak kaydedin. Mümkünse 16:9 oranında, 720p veya 1080p ve 60 MB altında tutun.
4. Oyundaki **Video seç** ile dosyayı açın. Üç saniyeden uzun videolarda kaydırıcıyla başlangıcı seçin. **Önizle** ve **Kaydet** düğmelerini kullanın.
5. **İlk sahneye dön** yalnızca o dükkândaki kişisel klibi kaldırır. Altı mekân ayrı klip saklayabilir.

Klipler sessiz oynatılır. Oyun video dosyasını bir sunucuya göndermez. Tarayıcıda IndexedDB kullanılır. Depolama kapalıysa oturumla sınırlı kullanım hakkında uyarı gösterilir. Oyun özgün videoyu ve başlangıç zamanını saklar. Dosya yeniden kodlanmaz. Yüklenen kişisel klip ZIP veya HTML çıktısına otomatik eklenmez.

## Kaynak haritası

- `src/model.ts` kayıt, dövüş, poz ve etkinlik türleri
- `src/rules.ts` oyun dengesi, ekonomi ve tur çözümleme
- `src/save-format.ts`, `src/save-store.ts`, `src/save-panel.ts` kayıt doğrulama, eski sürüm geçişi, saklama ve dosya aktarımı
- `src/game.ts` ekranlar, kontroller ve gezinme
- `src/identity.ts`, `src/growth.ts` karakter oluşturma ve gelişim
- `src/appearance.ts`, `src/arena/preview.js` gladyatörlerin vücut oranları, giyilebilir ekipman ve hareketli önizleme
- `src/plaza.ts`, `src/city/` şehir, vatandaşlar ve rotalar
- `src/battle.ts`, `src/arena/` dövüş sahneleri, pozlar ve temas efektleri
- `src/shops/` dükkânlardaki 3D karakterler, eşya modelleri, hareketler ve ışıklar
- `src/air.ts` ortak ışık, ateş ve bayrak çizimleri
- `src/music/` özgün beste, enstrümanlar, çalma zamanlaması ve ses ayarları
- `src/stories.ts`, `src/guild.ts` seçimler, meslekler ve mini oyunlar
- `src/cinema.ts`, `src/clips.ts` sahne, video aralığı, yerel depolama
- `scripts/portable.mjs` dağıtım çıktısından bağımsız HTML üretimi

`src/shops/action.js` içindeki `rooms` sırası iki sütunlu arka plan ve yedek kare atlaslarında aynıdır. `src/cinema.ts` özel klip yoksa `src/shops/stage.js` üzerinden sahneyi başlatır. Dükkân kapanınca sahnenin geometrileri, malzemeleri ve gölge haritası serbest bırakılır.
