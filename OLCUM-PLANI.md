# LUDUS · Kare süresi ölçüm planı

26 Aralık 2026 · Görev C5 · Durum: UHD 60 Hz düzeni ölçüldü, sonuçlar 8. bölümde

Amaç: arena, şehir, dükkânlar ve taverna odasında oyunun nerede yavaşladığını ve nedenini bulmak. Sonuç, hangi iyileştirmenin yapılacağına karar vermeli.

## 1. Ölçülecek sürüm

- **Commit:** `cadd686`. `Ludos` klasöründeki `main` eski, içinde taverna odası ve yeni harita yok.
- Bu commit'ten ayrı, temiz bir worktree açılır. `Ludos-claude` içindeki tamamlanmamış Cassius işi ölçüme karışmaz.
- Üretim derlemesi `npm exec -- vite build` ve `vite preview` ile açılır. Geliştirme sunucusunda ölçülmez.

## 2. Koşullar

| Koşul | Değer |
| --- | --- |
| Bilgisayar | i5-11400H, Intel UHD ve RTX 3050 Ti Laptop. Prize takılı, güç modu sabit |
| Tarayıcı | Normal pencereli Chrome 159. Oyunun yan paneli ve başsız Chrome kullanılmaz |
| Profil | Geçici Chrome profili. Gerçek oyun kaydına dokunulmaz |
| Pencere | 1366×768. En yavaş iki sahne ayrıca 1920×1080 |
| Ekran | Dizüstünün kendi ekranı. Pencere hep görünür, üstü örtülmez |

Üç düzen ölçülür:

1. **Intel UHD, 60 Hz:** ana karar ölçütü
2. **Intel UHD, 144 Hz:** yüksek yenileme hızında zamanlama
3. **RTX, 144 Hz:** yavaşlığın ekran kartından gelip gelmediğini ayırır

Arena `high-performance` ekran kartı ister, diğer sahneler istemez. Bu yüzden her çizim yüzeyinin gerçekte hangi kartı kullandığı kaydedilir. Beklenen kart görünmüyorsa ölçüm geçersizdir.

**Kayıtlar:** Sabah ve gece için iki hazır JSON kaydı, ikisinde de şöhret 198. Bu değer şehir nüfusunu ve tribünü en kalabalık hâline getirir.

## 3. Ne kaydedilir

| Ölçü | Neyi gösterir |
| --- | --- |
| Çizim aralığı: ortanca, p95, en uzun | Oyuncunun gördüğü akıcılık |
| Kare başına JavaScript süresi | İşlemci yükü |
| Kare başına ekran kartı süresi | Gölge, çözünürlük ve malzeme yükü. Tarayıcı desteklemezse "yok" yazılır |
| Çizim çağrısı sayısı | Sahnenin kaç parçada çizildiği |
| 50 ms'yi aşan işler | Donmalar |
| Bellek, tuval ve WebGL bağlamı sayısı | Geçişlerde birikme |

`requestAnimationFrame` hızı tek başına yetmez. Oyun bazı kareleri bilerek atlıyor, bu yüzden **gerçek çizimler** sayılır. Önceki "şehir dururken 140 kare/sn" ölçümü büyük olasılıkla bu iki sayıyı karıştırıyor: koddaki sınır 144 Hz'de en fazla 72 çizime izin veriyor.

Kayıt aracı sayfaya dışarıdan eklenir, oyun kaynağı değişmez. Aracın kendi yükü, açık ve kapalıyken alınan iki kısa Chrome performans kaydıyla karşılaştırılır.

### Koddaki sınırlar

Yük hiç olmasa bile beklenen çizim aralığı:

| Sahne | 60 Hz | 144 Hz |
| --- | ---: | ---: |
| Şehir, dururken | 16,7 ms | 13,9 ms |
| Şehir ve taverna, yürürken; arena, hamlede | 16,7 ms | 6,9 ms |
| Arena ve taverna, beklerken | 33,3 ms | 34,7 ms |
| Dükkân, ilk 3 saniye | 16,7 ms | **20,8 ms** |
| Dükkân, sonrası | 33,3 ms | 34,7 ms |

Dükkân girişi 144 Hz'de yük olmasa da 48 kare/sn'ye düşüyor. Bu bir zamanlama kusuru, ekran kartı sorunu sayılmamalı.

## 4. Sahneler

### A · Sürekli yük

10 saniye ısınma, 30 saniye kayıt, 3 tekrar.

| No | Sahne |
| --- | --- |
| A1 | Şehir, sabah, dururken |
| A2 | Şehir, gece, dururken |
| A3 | Taverna, gündüz 5 müşteri |
| A4 | Taverna, gece 9 müşteri |
| A5 | Arena, hamle beklerken |
| A6 | Rufus'un dükkânı, giriş bittikten sonra |
| A7 | Flora'nın hamamı, buhar açık |

### B · Kısa hareketler

| No | Hareket | Tekrar |
| --- | --- | ---: |
| B1 | Şehirde uzak iki durak arasında yürüyüş, gece | 10 |
| B2 | Tavernada kapıdan en uzak masaya yürüyüş, gece | 10 |
| B3 | Arenada hızlı, ağır, savuşturma ve Ay Işığı | Her biri 10 |
| B4 | Beş dükkânın ilk 3 saniyesi: Rufus, Bruno, Milo, Flora, Titus | Her biri 5 |

### C · Açılış ve donmalar

Her biri 5 kez soğuk (yeni profil), 5 kez sıcak (aynı oturumda ikinci açılış). Tıklamadan ilk görünen kareye kadar geçen süre ve en uzun donma yazılır.

- "Şehre gir"
- Arena kartı
- İlk dövüş
- Taverna
- Rufus'un dükkânı

### D · Birikme

Şehir → dükkân → şehir → taverna → şehir → arena → şehir turu 20 kez. 1., 10. ve 20. turda çöp toplama sonrası bellek ve bağlam sayısı karşılaştırılır.

### E · Telefon

A2, A4, A5 ve B3, USB ile bağlı gerçek telefonda yatay ekranda tekrarlanır. Masaüstünden ayrı raporlanır. Telefon yoksa bu bölüm açık kalır, tarayıcıdaki mobil görünüm yerine geçmez.

## 5. Geçme ölçütleri

Karar, Intel UHD 60 Hz düzeninde verilir.

| Durum | Hedef |
| --- | --- |
| Şehir, yürüyüş, dövüş ve dükkân girişi | p95 çizim aralığı 20 ms altında |
| Arena, taverna ve dükkân, beklerken | p95 en fazla 37 ms |
| İşlemci veya ekran kartı, hareketli karede | p95 en fazla 12 ms, 60 Hz için pay bırakır |
| Sıcak açılışta en uzun donma | 100 ms altında |
| 20 turdan sonra | Bağlam sayısı sabit, bellek 10. turdan 20. tura en fazla %5 artar |

İlk satır yol haritasındaki hedef. Diğerleri bu planın önerisi. Tekrarlar arasında ortanca %10'dan fazla oynarsa ölçüm yenilenir.

Bilinen risk: önceki tek ölçümde gece tavernası Intel UHD'de yaklaşık 25 ms çıktı. B2'nin hedefi aşması beklenir.

## 6. Sonuca göre ne yapılır

| Bulgu | İlk denenecek |
| --- | --- |
| Ekran kartı süresi yüksek, çözünürlük düşünce azalıyor | Uyarlanabilir çözünürlük |
| Ekran kartı süresi yüksek, çözünürlükten az etkileniyor | Gölge boyutu, VSM yerine PCF, daha az geçiş |
| JavaScript süresi yüksek | Chrome profilinde en pahalı işlev. Şehirde önce 2B efektler |
| Süreler düşük, aralık düzensiz | Kare atlama sınırları |
| Yalnız soğuk açılış yavaş | Shader ve modelleri önceden hazırlama (A4) |
| Bellek veya bağlam artıyor | Sahne temizliği, ortak çizici |
| Her şey hedefte | Optimizasyon yok. Kalan pay kontur ve ışık denemesine ayrılır |

Çözünürlük etkisi, en yavaş iki sahne yarı ölçekte tekrar ölçülerek bulunur. Bir seferde tek değişiklik yapılır ve aynı ölçüm yinelenir.

## 7. Teslim ve süre

- Ham sonuçlar JSON, özet tablo ve en yavaş üç bulgu.
- Astra'nın alanındaki çizim düzeltmeleri `HANDOFF.md` üzerinden iletilir.
- A bölümü düzen başına 14 dakika, üç düzende **42 dakika** kayıt sürer. B, C, D ve telefon buna eklenir.
- Emre'den gerekenler: ekranı 60 ve 144 Hz arasında değiştirmek, ölçüm sırasında bilgisayarı kullanmamak ve varsa telefonu bağlamak.

## 8. Sonuçlar · Intel UHD, 60 Hz

26 Aralık 2026, 22:48–23:29. Commit `cadd686`, Chrome 159, 1366×768. Ham veriler `tools/olcum/sonuclar/uhd60/` içinde. Bütün parçalar pencere örtülmeden ve girdi olmadan tamamlandı.

Süreler p95, tekrarların en kötüsü. Çizim aralığı oyunun kare gönderme sıklığıdır, ekrana ulaşan kareyi doğrudan ölçmez.

| Sahne | Çizim aralığı | JavaScript | Ekran kartı | Hedef |
| --- | ---: | ---: | ---: | --- |
| Şehir, sabah | 16,8 ms | 6,5 ms | 3,8 ms | Geçti |
| Şehir, gece | 16,8 ms | 5,8 ms | 2,6 ms | Geçti |
| Şehirde yürüyüş, gece | 16,8 ms | 6,1 ms | 2,6 ms | Geçti |
| Arena, beklerken | 33,5 ms | 2,7 ms | 7,7 ms | Geçti |
| Arena, hamlede | 16,9–33,4 ms | 6,8 ms | 7,9 ms | Yük geçti, aralık hızlı vuruş dışında geçmedi |
| Dükkân girişleri | 16,8–33,2 ms | 1,6 ms | 7,8 ms | Yük geçti, aralık Rufus'ta geçmedi |
| Dükkân ve hamam, sonrası | 33,5 ms | 1,5 ms | 7,1 ms | Geçti |
| Taverna, gündüz | 33,5 ms | 2,2 ms | **21,0 ms** | Aralık geçti, yük hedefin üstünde |
| Taverna, gece | 33,5 ms | 3,3 ms | **23,2 ms** | Aralık geçti, yük hedefin üstünde |
| Tavernada yürüyüş, gece | **33,5 ms** | 7,3 ms | **24,3 ms** | Geçmedi |

### Açılışta en uzun donma

Beş denemenin ortancası. Hedef sıcak açılışta 100 ms altı.

| Açılış | Soğuk | Sıcak |
| --- | ---: | ---: |
| Taverna | 3.064 ms | 711 ms |
| Şehre gir | 1.021 ms | 501 ms |
| Rufus'un dükkânı | 394 ms | 155 ms |
| Arena kartı | 350 ms | 255 ms |
| Dövüş | 150 ms | 77 ms |

### Pencere boyutunun etkisi

Ekran kartı süresinin ortancası, beklerken:

| Sahne | 683×384 | 1366×768 | 1880×900 |
| --- | ---: | ---: | ---: |
| Taverna, gece | 7,6 ms | 22,2 ms | 23,8 ms |
| Arena | 4,6 ms | 7,1 ms | 8,7 ms |

Taverna 1,05 milyon pikselde sınırlandığı için büyük pencerede az artıyor. Gölgesi zaten her karede çizilmiyor, yani gölgeyi küçültmek bu yükü azaltmaz.

### Bellek ve ölçümün güvenilirliği

- 20 turda 5 WebGL bağlamı sabit kaldı. Bellek 10. turdan 20. tura 18,6 MB'tan 18,9 MB'a çıktı (%1,6). Birikme görülmedi.
- Aracın yükü ana iş parçacığında 0,5 puanın altında veya bu düzeyde.
- Sürekli sahnelerdeki 21 kaydın 10'unda 250–480 ms'lik tek bir duraklama var. Aynı anda oyunda uzun iş kaydedilmedi. Neden bilinmiyor.
- Arenadaki 33 ms'lik aralıkların nedeni de bilinmiyor. İşlemci ve ekran kartı süreleri düşük.
- Gece şehrinde JavaScript ortancası tekrarlar arasında %10'dan fazla oynadı (3,2–4,1 ms). Hedefin çok altında olduğu için yinelenmedi.
- Arka planda ChatGPT ve Edge açıktı.
- Ölçülmedi: UHD 144 Hz, RTX 144 Hz ve telefon.

### Ölçümden sonra

Tablo, A4, A5, A8 ve taverna hızlandırmasından önceki `cadd686` sürümüne ait. Bu değişiklikler `main` içinde (`d25380c`), aynı koşulda yeniden ölçülmedi.
