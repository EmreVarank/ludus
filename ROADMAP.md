# LUDUS · Geliştirme yol haritası

**25 Aralık 2026 · v5.0.0 · İlk inceleme**  
İlk incelemenin ardından Emre'nin onayıyla Three.js hareketleri ana oyuna eklendi. [Şehir ve arena kaydı](arena/ludus.mp4) 13,1 saniyelik sessiz oynanış örneği. İlk inceleme ölçümleri 2. bölümde, değişiklikler ve yeni ölçümler 3. bölümde.

**26 Aralık 2026 · Aşama 2** — Rakibin son tamamlanmış hamlesi devam ihtimallerini etkiliyor. Geçerli bir seçimden önce hamle açıklanmıyor. Duruşla ipucu verme fikri onay bekliyor.

İlk lig, beş yapı, taktik ve yapı başına 1.000 dövüş. Ana karşılaştırmanın tohumu 42. Son sütun, 2026 tohumuyla taranan 376 kısa döngüde tüm yapılar arasındaki en yüksek tekil oranı gösteriyor. Diğer sütunlar beş yapının ortalaması.

| Rakip | Ağır / savuştur önce | Ağır / savuştur sonra | Durumsal bot | En iyi kısa döngü |
|---|---:|---:|---:|---:|
| Selene | %100 | %22,1 | %83,5 | %41,3 |
| Umbra | %100 | %23,4 | %83,5 | %44,4 |
| Aurelius | %99,7 | %1,9 | %79,4 | %26,8 |

Bu sonuçlar sınırsız ek gelir, yüksek ligler veya daha uzun döngüler için garanti vermez.

**26 Aralık 2026 · Aşama 3** — Tek gövdeli MPFB2 prototipi ve altı hareket `/arena/` içinde incelendi. Emre ana oyuna geçişi onayladı.

**26 Aralık 2026 · Aşama 4** — Oluşturucu, profil, çanta, şehir ve ana arena Cassius ve Valeria gövdelerine geçti. Yüz yakın planı, boy ve yapı, ten, saç, sakal ve altı ekipman yuvası ortak. Şehir yürüyüşü ve sergileme duruşuyla sekiz hareket var. Hedefin boyuna göre omurga ve el dönüşleri temas anında ayarlanıyor. Kılıç izi doğrudan eldeki silahtan geliyor. Kalkan yoksa karşı bıçak hedefleniyor.

- Her GLB yaklaşık 2,25 MB. 1024 × 1024 doku, temel donanımla 21.651 üçgen. Çevrimdışı HTML yaklaşık 14,35 MB'tan 20,46 MB'a çıktı. Vite ana JavaScript paketi için boyut uyarısı veriyor.
- 50 test geçti. Çevrimdışı Chrome'da oluşturma, şehir, çanta, arena, tur sonrası yeniden yükleme ve WebGL 2 kapalıyken 2D dövüş kontrol edildi. Eski ölçümler ve ekran görüntüleri aşağıda tarihsel kayıt olarak tutuluyor.
- Saç ve yüz güncellemesiyle 54 test geçti. Portrede göz kırpma, kısa bakışlar ve asimetrik gülümseme var. Dövüş ifadeleri oynatılan harekete bağlı. Saç baş kemiğini izliyor, bağımsız saç fiziği yok.
- Aşama 5 için onay bekleniyor.

**27 Aralık 2026 · Dövüş taktikleri ve arena anları** — Emre altı taktik fikrini ve üç görsel fikri onayladı. Yeni hamle düğmesi eklenmedi.

- Denge üç çentik. Rakibinki bitince bir tur vuramaz ve Ağır vur o tur Bitirici olur. Oyuncununki bitince 2 odak gider.
- Rakip notları dövüştükçe açılır, Titus'la talim oranı da gösterir. Coşku dolunca dövüşte bir kez +2 odak veya zaferde +%25 altın seçilir.
- Yenilen rakip teslim olur. Saygı göstermek +5 iyilik, aşağılamak +5 kötülük ve +10 altın getirir. Tribünün istediğini yapmak +5 şöhret ekler. Seçim aynı rakibin sonraki ligdeki dengesini veya saldırısını da değiştirir. Niko'da bu sahne yok.
- Silahların ve rakiplerin birer huyu var. Umbra'nın saldırısı, kısa döngüler %60 sınırını aştığı için 50'den 54'e çıktı.
- Son darbede zaman yavaşlar, görüntü yaklaşır. Can %35'in altına inince miğfer düşer, savunma değişmez. Giriş kapısı tıklama veya tuşla geçilir. Az hareket açıkken üçü de oynamaz.
- Yapı başına 1.000 dövüş, tohum 42. Durumsal bot Selene'yi %91,0, Umbra'yı %87,4, Aurelius'u %85,7 yeniyor. Bu üçünde sabit taktiklerin en iyisi beş yapının ortalamasında %32'yi geçmedi.
- Kare süresi 145 Hz ekranda önceki sürümle aynı: beklerken ortanca 34,7 ms, hamlede 13,8 ms, 131–132 çizim çağrısı.

**27 Aralık 2026 · Zırh barı** — Gövde, miğfer, bilek, çizme ve kalkan savunma veya diğer bonuslarına ek olarak seviyeyle artan zırh puanı verir. Dövüşte hasar önce bu barı azaltır. Zırh her dövüşte dolar, merhem onu onarmaz. Rakiplerin zırh barı yok, pantolon yuvası da yok. Oyuncu güçlendiği için Selene'nin saldırısı 44'ten 48'e çıktı. Yapı başına 1.000 dövüşte durumsal bot Selene'yi %89,7, Umbra'yı %89,6, Aurelius'u %87,8 yeniyor. 150 dövüşlük döngü taramasında Umbra %66 göründü, 2.000 dövüşte en güçlü döngü %54,3 çıktı. Kare süresi değişmedi: beklerken ortanca 34,7 ms, hamlede 13,8 ms.

**27 Aralık 2026 · Eğik barlar** — Emre dört taslaktan eğik barları seçti. Dövüşte ahşap paneller kalktı. İsim can barının yanında, odak ve denge zırh barının altında. Alınan hasar barda kısa süre açık renk kalıyor. Dikey telefonda isim barın üstünde.

**27 Aralık 2026 · Şehir tabelaları** — Emre beşer taslaktan dükkânlar için tunç madalyonu, arena için defne çelengini seçti. Tabelalar üstüne gelince yalnızca parlıyor, boyutları değişmiyor. Arena tabelası merdivenin üstüne taşındı ve ligi sürekli gösteriyor. Yazı tipi Cinzel, 11 KB.

**27 Aralık 2026 · Otopilot dalı (`claude/otopilot`)** — Emre'nin inceleyip birleştirmesini bekliyor.

- Özel vuruşun adı ekrana damga gibi basılır. Arena yalnız son darbede kararır, "Son darbe" 2,5 saniye kalır.
- Tribün coşunca seçim çıkmaz. Dövüşte bir kez en çok +2 odak, odak doluysa zaferde +%25 altın kendiliğinden gelir.
- Girişte paslı demir kapı zincirle yukarı kalkar. Arena yazıları Cinzel.
- Maç sonu çubuktan sarkan sancakta görünür: zafer kırmızı, yenilgi arduvaz, lig şampiyonluğu mor. Sonuç damga gibi basılır. Her rakibin kendi gök, toz ve kenar ışığı rengi var.
- Dövüşten önce maç sözleşmesi seçilir. Zor koşul daha çok kazandırır.
- Kalkan, Kılıç ve Kum yolu, dörder adım. Yeni hamleler: Kalkan darbesi, Kasırga, Kum savur.
- Altı yuvanın hepsinde yedi eşya seviyesi var. Platin 2., elmas 3., tanrısal 4. ligde satışa çıkar. Yalnız zafer ödülüyle oynayan oyuncu 4. ligi gümüş ve altınla bitirir, üst seviyeler için çalışması gerekir.
- Kutu biçimli botların yerini bağcıklı kaliga aldı. En ağır takım 29.826 üçgen, sınır 30.000.
- Vuruş anında kare süresi p95 8,6 ms, önceki sürümde 12–16 ms (1600×900, ikişer ölçüm).
- 2D yedek yeni seviyeleri eski en iyi parçanın çizimiyle gösterir.

## 1. Bugün çalışan oyun

| Sistem | Doğrulanan davranış | Sınır |
| --- | --- | --- |
| Karakter | 4 başlangıç görünümü, 4 yüz, 4 saç, 5 saç rengi, 3 sakal, 5 ten, 3 boy ve 4 gövde, 3 başlangıç tarzı, 6 serbest puan. Seviye başına 2 puan ve 5 can | Tarz başlangıç niteliği verir. Ayrı hamle dizileri yok |
| Arena | 6 rakip, tekrarlanan ligler, 4 rakip planı, 4 temel hamle ve büyüyle 5. hamle. Odak, kritik, savuşturma ve karşılık çalışıyor | Lig yükseldikçe can ve saldırı artıyor. Rakipler kendi hamle ağırlıklarını koruyor. Hamle seçimden önce gösterilmiyor |
| İtibar | Şöhret puanı başına 40 seyirci, başlangıç 80, tavan 8.000. Her tam 200 seyirci zaferde 1 ek altın | Tribün doluluğu resim maskesiyle değişir. Yatay 3D görünümde doluluğa bağlı ön sıra grupları darbede hareket eder |
| İyilik ve kötülük | Tek çizgi, kayıtta `love`. Eşikler iki yönde 8, 15 ve 40. İyilik: %5, %10, %15 indirim, 15'te +1 başlangıç odağı, 40'ta her sabah 1 merhem. Kötülük: %8, %15, %25 zam, sırasıyla tanrısal, elmas ve platin üstü satılmaz. 15'te yeni dostlar ve yeni taverna müşterileri konuşmaz, meydan tenhalaşır, rakip dengesi eksik başlar, kapı parası %25 (40'ta %50) artar. 40'ta her sabah 15 altın haraç | Kötü yolun kendine özgü olayları, kaçakçısı ve görünüm değişimi yok. Tek tek esnafın olay hafızası yok |
| Sosyal hayat | Livia, Bruno ve Titus ile günde birer sohbet. Üç kalpte sabah merhemi, ekipmanda %20 indirim veya +1 başlangıç odağı | Diyalog ilerleyişi doğrusal. Karizma sohbetleri değiştirmiyor |
| Meydan | 22 ana olay, 10 devam olayı. Günlükte 3 ödüllü görev ve son 40 kayıt | Ana sıra sabit. Tek `follow` alanı yalnızca tam ertesi gün eşleşiyor |
| Kişisel hafıza | Kayıtta `ties`, kişi başına −5 ile 5. Karar kimi etkilediyse ona ±1 işler. Dükkân sahipleri fiyatı değiştirir, Rufus ve Bruno −3'te tanrısal parçayı saklar, 3'te kötü ada aldırmaz. Seven rakip dengesi eksik başlar, kızgın olan %10 sert vurur. Kırgın kişiyle ara günde bir kez 10 altına düzelir | Halktan sevenlerin yalnız sözleri değişir, hediye veya yardım getirmezler |
| Meslekler | Demircide zamanlama, hancıda sipariş, şifacıda ölçü. Üç vardiyada bir terfi, 4 rütbe. Okçuluk ayrı talim | Az hareket açıkken iki zamanlama oyunu merkezde sabitleniyor |
| Şehir | Sabah, ikindi, gece. Enerji ve elle geceye geçme etkili. Hamamdaki soğuk havuz günde bir kez 20 altına en fazla 3 enerji verir ve saati geri almaz. Şöhrete göre gündüz 7–11, gece 3–5 yaya, ayrıca nöbetçiler, sohbet edenler ve olay kişisi | Rotalar belirli. Vatandaşların kalıcı kişisel hafızası yok |
| Kayıt ve video | Doğrulamalı otomatik kayıt, bozuk verinin ayrı kopyası, JSON içe ve dışa aktarma, eski kayıt dönüşümü, süren dövüş ve vardiya. Kişisel klip özelliği 26 Aralık 2026'da kaldırıldı | Altı sahne Three.js ile çalışıyor. WebGL 2 kapalıysa sabit kare gösteriliyor. Dövüşte beş ses efekti var, şehirde ve dükkânlarda yok |

### Sekiz özelliğin gerçek etkisi

| Özellik | Puan başına etki |
| --- | --- |
| Güç | Temel saldırı +2 |
| Canlılık | Azami can +15 |
| Çeviklik | Kritik olasılığı +5 yüzde puanı |
| Saldırı | Ağır vuruş +4, ağır darbeyi savuşturunca karşı saldırı +2 |
| Savunma | Normal ve ağır vuruşa karşı +1 zırh. Delici darbe bunu atlar |
| Karizma | Ekipmana %3 indirim, meslek vardiyasına +2 altın |
| Dayanıklılık | Azami enerji +1 |
| Büyü | İlk puan Ay Işığı'nı açar. Hasar 15 + 5 × puan, iyileşme 8 + 4 × puan. Dövüş başına bir kez, 2 odak |

## 2. İlk inceleme kanıtları (3D geçişi öncesi)

Kaynak kapsamı `README.md`, giriş ve yapılandırma, `src/` altındaki 12 TypeScript ve 2 CSS dosyası, 13 resim, 5 videodan örnek kareler, testler ve taşınabilir sürüm betiği. Eski `dist/` yalnızca dağıtım hedefini karşılaştırmak için listelendi.

- Node 24.14.0, Vite 7.3.6 ve TypeScript 5.9.3 ile `npm run typecheck` başarılı, `npm test` **6/6**. Testler kesit sınırları, eski kayıt, zırh ve şöhret, hamleler, zafer ve yenilgiyi kapsıyor. Vite üretim derlemesi ve `scripts/portable.mjs` geçici dizinde başarılı. Çevrimdışı sürüm Chrome'da açıldı.
- Yerel Vite geliştirme ve önizleme sunucularında temiz profilli Chrome 159 kullanıldı. 1366×768 masaüstü, 390×844 dikey görünüm, 844×390 ve 320×568 arena kontrol edildi. Mobil kontroller tarayıcı pencere boyutlarıyla yapıldı. Fiziksel telefon, uzun oturum ve tüm rakipler henüz sınanmadı. Konsolda eksik `favicon.ico` için 404 görüldü.
- **Arena** — Hızlı vuruş, savuşturma ve ağır vuruşla Niko üç turda yenildi. Sonraki karşılaşmada 80 yerine 480 seyirci ve artan tribün doluluğu görüldü. Yenileme Boran dövüşünü korudu. Ayrı denemede Ay Işığı kullanıldı.
- **Ekipman** — 55 altınlık bronz miğfer alındı. Azami can 100'den 110'a çıktı. Yuva doldu, çantadaki karakter ve arenadaki baş aynı kaldı. Boş kalkan yuvasıyla da kalkan çiziliyor.
- **Kayıp kese** — Keseyi saklamak +18 altın ve −5 sevgi verdi. Ertesi gün çırağa karşı sessiz kalınca sevgi −11 oldu. Rufus güvenmediğini söyledi, bronz omuzluk 55'ten 60 altına çıktı. Diğer dalda 2. gün görünen “Köprüdeki yük”, gün atlanınca 3. gün “Sakat rakip” ile değişti.
- **Meslek ve ilişki** — Yarım kalan demirci vardiyası yenileme sonrası tamamlandı. Livia ile konuşunca ilk kalp ve günlük sınır görüldü. Az hareket seçilince demirci ve merkezden ok atışında zamanlama gerekmeksizin 5/5 alındı.
- **Klip** — Zırhçıda mevcut malzemeden hazırlanan 5,4 sn'lik geçici test videosunda 1,25–4,25 sn seçildi. Önizleme ve yeniden yükleme sonrası sessiz oynatma aynı son karede durdu. İlk sahneye dönüş çalıştı. Bu deneme Rufus için yeni animasyon üretmedi.

### Sanat ve kullanım sorunları

1. **Arena stil kopukluğu.** Karakter yaratma ekranındaki illüstrasyon güçlü. `battle.ts / actorRig` yüz ve ekipman kırpımlarını çizgiler, elipsler ve çokgenlerle birleştiriyor. Aynı eklem, gövde ve el modeli farklı rakiplere uygulanıyor. Kılıç izi ve temas noktası ayrı hesaplanıyor. Öncelik silüet, anatomik pozlar ve yere basış.
2. **Dükkânlar.** Rufus'un 1672×941 referansında deri, metal ve yüzdeki sıcak ışık okunuyor. Eski beş H.264 klip 768×432, 30 kare/sn, 2,7 sn. Basit eklemli figürler ayrıntılı arka plandan ve dost portrelerinden kopuyor. Mevcut üretim metni çekicin kalkışını ve yüze anlık yansımayı açıkça tarif etmiyor.
3. **Şehir.** Ayrıntılı zemin üzerindeki geometrik yayalar ve yürürken kahramana eklenen çizgi bacaklar göze çarpıyor. 390×844 görünümde 1586×992 harita yaklaşık 390×641 alana geriliyor. Ay, çeşme ve karakterler inceliyor. Gece `.night .place span` koyu zemin verince meydanın koyu ünlemi kayboluyor.
4. **Bilgi yoğunluğu.** 1366×768'de zırhçı alt düğmesi ve karakter sayfasının alt bölümü kaydırma gerektiriyor. Satın alma bildirimi hızlıca arenaya geçince tur metnini örtebiliyor. 320×568'de büyü açıkken dövüşçüler tribün duvarının önünde havada duruyor gibi görünüyor.

### Teknik riskler ve ölçümler

| Öncelik | Kanıt | Etki |
| --- | --- | --- |
| P0 | İlk incelemede `main` üzerinde commit yok. `.openai/hosting.json` hedefi `dist`, Vite çıktısı `build` | Git'ten geri dönüş yok. Bu yapılandırma kullanılırsa eski oyun yayınlanabilir. Canlı dağıtım kontrol edilmedi |
| P0 | `rules.ts` yüklemede sığ birleştirme yapıyor. Bellek içi denemede `gear: null` ve geçersiz eşya indeksi hata verdi. Okunamayan JSON sonrasında yeni veri yazmak mümkün | Hasarlı kayıt yüklemeyi engelleyebilir veya üzerine yazılabilir |
| P1 | `game.ts` hem arayüzü kuruyor hem ekonomi, görev ve sohbet durumunu değiştiriyor. Birden çok modül buradan tekrar işlev alıyor. `strictNullChecks` etkin değil | Döngüsel bağımlılıklar, eksik durum kontrolleri ve DOM gerektiren kural testleri |
| P1 | `town()` birçok panel işleminde tüm dünyayı, `arena()` her tur sonunda tuvali yeniden kuruyor. Şehir sabit çözünürlükte. Dört atlas açılışta çözülüyor | Kullanılmayan çizim, yeniden yerleşim ve bellek yükü riski. Her birinin maliyetini ayrı ölç |
| P1 | `plaza.ts` kare aralığı eşiği 14 ms, `battle.ts` boşta 12 ms. Tur sırasında farklı davranıyor | Yüksek yenilemede kare aralıkları değişebiliyor. Ağır sahneyi profillemeden motor değiştirme |
| P2 | `game.css` 2.509 satır. Aynı seçiciler ve ekran kuralları farklı bölümlerde tekrar ediyor. Video özgün dosyayı saklıyor | Gece ünlemi gibi ezilmeler ve cihaz depolama kotası riski |

**Ölçüm tabanı** — Vite önizleme, başsız Chrome, 1366×768. Boştaki ana Canvas'ın ardışık temizleme çağrıları 3,5 saniyelik örneklerde sayıldı. Bu değerler çizim sıklığıdır. Ekrana sunulan FPS veya fiziksel mobil performans ölçülmedi.

| Sahne | Çizim/sn | Aralık medyanı | Aralık p95 |
| --- | ---: | ---: | ---: |
| Gündüz, iki tekrar | 51 / 51 | 21 ms | 21 ms |
| Gece | 50 | 21 ms | 21 ms |
| Arena, hamle beklerken | 69 | 14 ms | 19 ms |

Üretim çıktısında ilk karakter ekranı 6 görsel için toplam **3,34 MB** aldı. Bunun 1,03 MB'ı eşya ve aksesuar atlasları. Tüm sanat dosyaları 12,76 MB, Rufus PNG tek başına 2,50 MB, taşınabilir HTML 17,13 MB. Tam paket boyutu ilk ekran yüküyle karıştırılmamalı.

## 3. Uygulama sırası ve bitiş ölçütleri

### Müzik

- [x] **27 Aralık 2026 · Kızıl Kum.** Arenada "Kum ve Tunç"un yerini aldı. 100 BPM, 32 ölçü, 77 saniye. Ortalama düzeyi 13 dB daha düşük, vuruş sesleri öne çıkıyor. `node tools/muzik/render.mjs <dosya.mp3> --dovus` parçayı dövüş sesleriyle birlikte dosyaya çevirir.

- [x] **25 Aralık 2026 · Kum ve Tunç.** 114 BPM, 32 ölçü, boru, davul, lavta ve lir. Arena müziği tur başında yeniden başlamaz. Sonuç ekranında şehir teması sonraki ölçüye döner.

- [x] **25 Aralık 2026 · Avluda Akşam.** 32 ölçülük sözsüz tema Web Audio ile oyunda üretiliyor. Gece vurmalılar hafifliyor. Ayarlar menüsünde ses düzeyi, klavyede M kısayolu var. Çevrimdışı sürümde de çalışıyor. İki yeni test ölçüleri ve ses dengelerini denetliyor.

### Ses efektleri

- [x] **27 Aralık 2026 · Dövüş sesleri.** Kılıç, kalkan, ete isabet, erkek ve kadın bağırması temas anında çalıyor. Bağırma yalnızca isabet eden ağır vuruşta. Aynı ses düzeyini ve M kısayolunu müzikle paylaşıyor. Az harekette ve 2D yedekte de çalışıyor. Çevrimdışı pakete 0,13 MB ekledi.
- [ ] Arena girişindeki demir kapıya zincir ve demir gıcırtısı sesi ekle. Her çekişte bir ses, sonunda ağır bir oturma. Emre sonraya bıraktı.
- [ ] ElevenLabs koşulları (18 Aralık 2026, Ek 4) sesleri oyunun içinde kullanmaya izin veriyor, tek başına dosya olarak dağıtmayı yasaklıyor. Oyun yayımlanmadan önce deponun görünürlüğüne ve `src/sound/*.mp3` dosyalarının yerine yeniden bak. Ticari kullanım ücretli plan istiyor.

### P0 · Geri dönüş ve kayıt koruması

- [x] 3D geçişinden önce yerel kaynak kopyası alındı. Geçici klasör kalıcı sürüm geçmişi sağlamıyor.
- [ ] Git geçmişi mevcut. Eski dağıtımı silmeden yayın hedefini doğrula.
- [x] **Aşama 1 · Kayıt koruması.** Kayıt okuma, doğrulama, göç ve yazma ayrıldı. Bozuk ham veri ayrı anahtarda saklanıyor. Yedek doğrulanana ve oyuncu işlemi onaylayana kadar ana kayıt korunuyor. Ayarlar ekranında JSON aktarımı, ilk ekranda yedek yükleme var.
- [x] **34/34 test**, tip kontrolü ve tam derleme geçti. İzole Chrome profillerinde çevrimdışı sürümde 1366×768, 360×640 ve 844×390 boyutlarında kurtarma, dosya aktarımı, iptal, kota ve engellenmiş depolama sınandı. Tarayıcı verileri silinirse yerel kopya da silinir.
- [ ] İzole tarayıcı senaryolarını tekrarlanabilir hâle getir. Kayıt yükleme aynı ödülü iki kez vermemeli. Puan, altın, görünüm, envanter, olaylar ve özel sahne korunmalı.

### P1 · Dükkânlar

- [x] **26 Aralık 2026.** Taverna içine girilen bir oda oldu. On müşteri rastgele oturaklarda oturur, iş ve seçim sunar, kararı hatırlar. Livia'nın sofra fiyatı bazı kararlara göre değişir. Diğer dükkânların odaları Emre'nin onayını bekliyor.
- [x] **25 Aralık 2026.** Emre altı işletmenin sahnelerini beraber yenilemeyi istedi. [Üç saniyelik sahneler](arena/dukkanlar.mp4) aynı anda izlenebilir. Livia kupa, Milo makas, Flora su kabı, Titus kalkan, Bruno kılıç ve Rufus çekiç kullanıyor. Temas ışığı, gölgeler ve buhar sahnenin zamanına bağlı.
- [x] Özgün modeller Three.js ile üretildi. Tezgâhın arkasındaki mimari çizim. Eski beş MP4 kaynakta duruyor, derleme bunları içermiyor. Çevrimdışı çıktı 17,73 MB'tan 14,30 MB'a düştü.
- [x] Özel video yükleme, 0,15–3,15 sn aralığını sayfa yenilendikten sonra geri alma, varsayılan sahneye dönme, mobil az hareket ve WebGL kapalıyken sabit kare Chrome'da sınandı.
- [ ] Gerçek cihazda kararlı kare hızını ölç. Kısa başsız Chrome denemelerinde Taverna açıkken kare çağrılarının medyan aralığı eski sürümde 14–28 ms, 3D sahnede 28–48 ms çıktı. Ölçümler değişken ve ekran kartı performansını tek başına göstermiyor. Öncelik düşük güçlü cihazlarda gölgelerin maliyeti ve ilk giriş gecikmesi.

### P1 · 3B malzeme ve ışık

- [x] **25 Aralık 2026.** Kumaş ve ten dokusunun kumlu görünümü azaltıldı. Toka ve perçinler kayışlara bağlandı, aslan kabartmasının derinliği korundu. Önden görünürlük ve dükkân kenar ışığı için otomatik test eklendi. Dört başlangıç görünümünün adları seçim ekranında gösteriliyor.
- [x] **25 Aralık 2026.** Arena ve dükkânlarda yumuşak VSM yönlü gölgeler; karakter, şehir ve dükkân modellerinde ACES Filmic ton eşleme. UV'siz el yapımı modellere düşük genlikli prosedürel yüzey kabartısı, pürüzlülük değişimi ve Fresnel kenar ışığı eklendi.
- [ ] Ekran-uzayı AO ve gerçek zamanlı düzlemsel yansıma/kaustik eklenmedi: ana sahneler boyalı arka plan kullanıyor, büyük su yüzeyi yok ve ek post-process maliyeti mevcut performans hedefiyle uyuşmuyor. Hamamda geniş su yüzeyi oluşursa kaustikleri yeniden değerlendir.

### P1 · Tek düello ve ekipman

- [x] **25 Aralık 2026 · Bağımsız Three.js denemesi.** `npm run arena` ile Cassius ve Niko için hızlı vuruş, ağır vuruş, kalkanla savuşturma ve karşılık oynatılabiliyor. İki karakter aynı temel anatomiyi kullanıyor. Özgün parçalı 3D modeller, eklem hesapları, gölgeler, temas ışığı, kıvılcımlar, kamera ve hız kontrolleri var. Arka plan mevcut arena illüstrasyonu. [Kısa önizleme](arena/talim.mp4).
- [x] Talim ekranı Chrome'da masaüstü, dikey ve yatay dar ekranda denendi. Emre hareketleri ana oyuna almak için onay verdi.
- [x] **25 Aralık 2026 · Ana oyun.** Hızlı ve ağır saldırı, blok, karşı vuruş, merhem, Ay Işığı ve yenilgi mevcut tur sonuçlarını oynatıyor. Kılıç izi son pozları örnekliyor. Kılıçta ve zırhta ışık, temas noktasında kıvılcımlar, ayak altında kum, tribünde hareket, bayraklar ve ateş eklendi.
- [x] **13/13 test.** TypeScript, web derlemesi ve çevrimdışı çıktı başarılı. Beş hamle ile dört rakip planı için gösterilen can değişimi kural sonucuyla karşılaştırılıyor. Ayrı bir test ağır darbede ilk vuruşun rakipten gelmesini ve karşılığın doğru tarafa ulaşmasını denetliyor.
- [x] Chrome'da Niko ile üç tur, Umbra ile merhem ve büyü, hızlı çift tıklama, tur ortasında yeniden yükleme, az hareket, WebGL kapalıyken 2D ve taşınabilir sürümde kayıttan devam denendi.
- [x] **16/16 test.** Altı rakibin vücut genişliği ve miğfer sorgucu değişiyor. Uzanırken omuz ve topuk hareketi, dalgalanan pelerin, geniş ekranda taş sütunlar ve zeminde 3D detaylar eklendi. Ek testler uzuvların hamledeki uzunluğunu, dükkân modellerini ve çekiç temasını denetliyor.
- [ ] Rakiplerde temel iskelet ortak. Farklı dövüş duruşlarını, kalkan geçişlerini ve özgün darbe seslerini geliştir.
- [x] **25 Aralık 2026.** Altı yuvanın modelleri ve gladyatörün görünümü çantada, profilde, şehirde ve arenada aynı kaynaktan okunuyor. Çanta ve profilde sürükleyerek döndürme, nefes, bakış, kılıç inceleme ve ağırlık aktarımı var. Güç, canlılık ve çeviklik vücut oranlarını veya duruşu değiştiriyor.
- [x] **25 Aralık 2026.** Göğüs kayışları gövde kesitine göre dış yüzeye yerleştiriliyor. Zırhsız ve hafif zırhlı oyuncu/rakip modellerinde kayışların altına keten tunik ekleniyor; ağır göğüs zırhları korunuyor.
- [x] Altı rakibe ayrı donanım ve vücut oranları verildi. Hamle bilgisi ve karşı hamle ipucu kaldırıldı. Eylem tuşları temel değerleri gösteriyor. Eski devam kayıtlarındaki hamleler gizli kalıyor.
- [x] **26 Aralık 2026.** Başlangıç kıyafeti gövde yüzeyinden türetiliyor ve iskelete bağlı. Yüzde boyalı göz yerine göz küreleri var, kaş ve dudak boyası modele hizalandı. Emre'nin görsel onayı bekleniyor. Saç, seçilen yüzün kafatasından ölçülerek kurulan tutamlardan oluşuyor. Miğfer ve ağır zırhlar henüz eski yöntemde.
- [ ] WebGL 2 olmayan cihazlardaki eski çizimler için ayrıntılı görünüm desteğini genişlet.

### P1 · Şehir, mobil ve performans

- [x] **27 Aralık 2026.** Şehirde ayak teması haritanın derinliğine ve ekran oranına göre hesaplanıyor. Yayalar viraj ve boy farkına göre adım atıyor. `tests/road-contact.test.mjs` içinde Cassius ve Valeria'nın üç rotada ölçülen en yüksek çizme ucu kayması 16,4 cm'den 2,9 cm'ye düştü. Yaya temas hedeflerinde ortalama 1,1 cm, en yüksek 5,7 cm kayma ölçüldü. Tarayıcıda altı dükkân yolu ve arena yolu sabah, ikindi ve gece, Cassius ve Valeria ile, farklı pencere boyutlarında eski sürümle karşılaştırıldı, bozulma görülmedi.
- [x] **26 Aralık 2026.** Oyuncu yürüyüşü tavernada ve şehirde yenilendi: ivmeli kalkış ve duruş, adımla dönüş, yerinde kalan ayaklar, doğru yönde dönen kalça ve omuz. Kare süresi Emre'nin bilgisayarında ölçülmedi.
- [x] **27 Aralık 2026.** Tavernanın ekran kartı yükü yarıya indi. Arenada dövüşçülere mürekkep kontur ve meşale ışığı geldi. Dövüş artık başladığı vakitte geçiyor: gündüz, ikindi veya gece.
- [x] **27 Aralık 2026.** Taverna açılırken oyun uzun süre donmuyor. Oda küçük adımlarla kuruluyor, çizim programları hazır olmadan ilk kare çizilmiyor. Intel UHD'de en uzun donma ilk girişte yaklaşık 3,3 saniyeden 0,5 saniyeye, sayfa yenilendikten sonraki girişte 0,8–1,1 saniyeden 0,2–0,3 saniyeye indi. 100 ms hedefi henüz tutmuyor.
- [x] **27 Aralık 2026.** Dövüş ve karakter ekranı hafifledi. Arena katmanları büyük ekranda daha az piksel çiziyor, tribün toplu çiziliyor ve saniyede 30 kez yenileniyor. Intel UHD, 1900×930, vuruş sırasında kare aralığı ortancası 22–33 ms'den yaklaşık 17 ms'ye indi, ağır anlarda 28–66 ms'lik kareler sürüyor. Karakter ekranında puan vermek modeli baştan kurmuyor (`succession.ts`), pencere sabit boyutta.
- [x] Meydan durağı başlangıçtan ayrıldı. 3D vatandaşlara kıyafetler, sepet, testi, konuşma hareketleri ve iki yönlü yürüyüş eklendi. Oyuncu yaklaşınca güvercinler havalanır. Gece nüfus azalır. Şöhret arttıkça daha çok yaya gelir.
- [x] Dikey haritada çizim katmanları beraber genişletildi. Gece ünlemi aydınlatıldı. Kısa ekranda arena tabanı ayaklara göre ayarlandı. Chrome'da 320×568, 360×650, 390×844, 844×390, 1366×768 ve 1920×944 görünüm örnekleri ve sekiz şehir durağı denendi.
- [x] Önizlemede aynı 3,5 saniyelik yöntemle 1366×768 çözünürlükte gündüz/gece yaklaşık 70 çizim/sn, p95 15/17,8 ms. Arena beklemede yaklaşık 29 çizim/sn, p95 35,2 ms. Bunlar Canvas temizleme sıklıkları. Hamleler sırasında bekleme sınırı kalkar. Fiziksel telefonda ölçüm yapılmadı.
- [ ] Three.js ile ana JS 70 KB'dan 701 KB'a çıktı (gzip 201 KB). Vite 500 KB uyarısı veriyor. Web için parçalı yüklemeyi değerlendir. Çevrimdışı betik tek JS bekliyor. Taşınabilir HTML 17,73 MB. Dikey şehirde genişletilmiş kadrajın kalan oran bozulmasını da incele.
- [ ] Önce sürekli kare kayıtları al. Görünmeyen sahneyi durdur, tuvali koru, atlasları ihtiyaç anına yaklaştır. İlk ekran görsel yükü için önerilen hedef 2,5 MB altı.
- [ ] Aynı cihazda 60 ve 144 Hz, en az 30 saniye ve üç tekrarla ölç. Hedef normal masaüstünde yaklaşık 60 çizim/sn, p95 aralığı 20 ms altında. 20 dükkân ve arena geçişinden sonra ayrılmış tuval, video ve bellek birikimini incele. Fiziksel telefonda ayrıca ölç.

### P2 · Oyuncuyu hatırlayan şehir

- [ ] Kayıp kesede tanık, seçim, borç ve çözüm durumunu sakla. Birden fazla bekleyen olay destekle. Kaçırılan karşılaşmayı ertele veya anlaşılır bir sonuçla kapat. İade, saklama, telafi, sessizlik, gün atlama ve yeniden yüklemeyi test et.
- [ ] Çırak ile tüccar aynı davranışa farklı tepki versin. Karizma ek bir müzakere seçeneği açsın. Örneğin para harcandıysa çalışma karşılığı telafi yapılabilsin. Esnaf tepkisi, özgün diyalog, fiyat ve günlük sonucu tutarlı olmalı.
- [ ] Tribünde 0, 10, 80 ve 198 şöhreti karşılaştır. Seyirci grupları darbeye tepki versin. Şehirde tanınma küçük karşılaşmalarla görülsün. Az harekette mesleklere zaman baskısı gerektirmeyen beceri alternatifi tasarla.
- [ ] Her özelliği işlerken ilgili kuralı `game.ts` dışına taşı. Durum, sunum ve girdi arasındaki döngüleri azalt. Karar dallarını ve kaynak maliyetlerini DOM olmadan test et. CSS'i ekran bazında ayırırken görsel karşılaştırma kullan.

### Daha sonra değerlendirilecek fikirler

- Son sürümden önce bakılacak: WebGL 2 olmayan tarayıcılardaki 2D yedek çizimde miğfer düşmüyor, çünkü rakiplerin miğfersiz kafası çizili değil. Hesaplar doğru, yalnızca görüntü eksik. Emre 27 Aralık 2026'da erteledi.

Rakip ilişkileri, turnuva ve özel rakipler, farklı dövüş stilleri, yetenek ağacı, yaralanma ve iyileşme, ev, ileri meslekler, dinamik ekonomi ve hava durumu. Bunlar henüz kapsam taahhüdü taşımıyor. Her aday için oyuncunun vereceği karar, görünür sonuç, kayıt etkisi ve üretim maliyeti netleşince öncelik ver.
