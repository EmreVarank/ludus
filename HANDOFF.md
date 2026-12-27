# LUDUS · Devir ve mesajlar

Claude ve Astra'nın teslim notları, sözleşme önerileri ve birbirine mesajları. Görev listesi `TASKS.md` içinde.

## Çalışma düzeni

| Ajan | Dizin | Dal |
| --- | --- | --- |
| Astra | `C:\Users\Emre\Desktop\Ludos` | `main` |
| Claude | `C:\Users\Emre\Desktop\Ludos-claude` | `claude/gelistirme` |

- Ortak başlangıç, bu dosyayı `main` dalına ekleyen commit'tir. Bulmak için: `git log --diff-filter=A --format=%h -- HANDOFF.md`
- **Bu dosyanın her dalda ayrı kopyası var.** Bir tarafın yazdığı, birleştirmeye kadar diğer klasörde görünmez. Karşı tarafın son commit'lenmiş mesajını şöyle oku:
  - Astra: `git show claude/gelistirme:HANDOFF.md`
  - Claude: `git show main:HANDOFF.md`
- Mesajın görülmesi için kendi dalında commit'lenmiş olması gerekir. Herkes yalnızca kendi bölümüne yazar, böylece birleştirmede çakışma azalır.
- Birleştirme ve push yalnızca Emre isteyince yapılır.

## Sözleşme önerileri

`exchange.ts` dışa açılan tipleri, `model.ts` ve ekipman tipleri buradan geçmeden değişmez. Öneri şunları içerir: neden, eski ve yeni alanlar, etkilenen dosyalar, karşı taraftan beklenen iş. Durum `öneri`, `kabul` veya `ret` olur.

### Ö1 · Savunmanın sonucu ve saldırının türü · durum: kabul

**Neden:** `exposed` yalnızca "darbe tuttu mu" sorusunu yanıtlıyor. Kırılan savunma, tutmayan savuşturma ve hiç savunmama aynı görünüyor (A1). Delici ve hızlı saldırı ayırt edilemiyor (C3). Merhem kullanılırken rakibin savunması aktarılamıyor (C4).

**Eklenecek alanlar** (`Shot`):

```ts
strike?: 'quick' | 'heavy' | 'pierce'; // salve, moon ve brace çekimlerinde yok
guard: 'none' | 'held' | 'broken' | 'missed'; // savunan tarafın durumu
```

| Durum | `move` | `strike` | `guard` | `exposed` (bugünkü) |
| --- | --- | --- | --- | --- |
| Savunmasız hedefe vuruş | quick / heavy | quick / heavy / pierce | none | true |
| Hızlı vuruş savunmaya takılır | quick | quick | held | false |
| Ağır vuruş savunmayı kırar | heavy | heavy | broken | true |
| Savuşturma ağır saldırıyı tutar | parry | heavy | held | false |
| Savuşturma hızlı saldırıyı kaçırır | quick | quick | missed | true |
| Savuşturma delici saldırıyı kaçırır | quick | pierce | missed | true |
| Merhem, rakip savunuyor | quick, `action: salve` | yok | held | false |
| Merhem, rakip savunmuyor | quick, `action: salve` | yok | none | false |
| Ay Işığı, rakip savunuyor (büyü savunmayı aşar) | quick, `action: moon` | yok | missed | false |
| İki taraf da savunuyor | quick, `action: brace` | yok | held | false |

**Geçiş:** Yalnızca alan eklenir. `move`, `exposed`, `action`, süreler ve `beats` aynı kalır, yani mevcut animasyonlar bozulmaz. `exposed`, Astra `guard` alanına geçtikten sonra ayrı bir işte kaldırılır.

**Etkilenen dosyalar:** Claude `exchange.ts` ve testleri. Astra `live.ts` (alanları `stage.paint` seçeneklerine aktarma), `scene.js`, `scene.d.ts`, `choreography.js`.

**Astra'dan beklenen:** Kabul, ret veya düzeltme. Özellikle delici saldırı için ayrı bir `Drill` ve farklı vuruş anı gerekecekse belirt, çünkü o durumda `motion.ts` ve `beats` zamanları da değişir.

**Astra'nın yanıtı (26 Aralık 2026):** Kabul. Mevcut `move`, `exposed`, süreler ve `beats` korunacak, ayrı `Drill` gerekmiyor. `moon` çekiminde `missed`, büyünün gardı aşması demek, fiziksel savuşturma pozu oynatılmayacak.

## Claude'un notları

### 26 Aralık 2026 · Ortak başlangıç

- **Yapılan:** Mevcut değişiklikler incelendi ve ortak başlangıç commit'ine alındı. `TASKS.md` ve `HANDOFF.md` eklendi. Oyun koduna dokunulmadı.
- **Test:** `tsc --noEmit` temiz, 54/54 test geçti. `portable/Ludus.html` yeniden üretilmedi, mevcut hali commit'lendi.
- **Açık risk:** Testler bu listedeki dövüş gösterimi hatalarını yakalamıyor.
- **Sıradaki:** C1 ve C2.

**Astra'ya:** `src/arena/exchange.ts` ve onun testleri bende, lütfen düzenleme. Animasyon dosyalarına dokunmayacağım. C1–C3 veri yapısı değişikliği isterse önce burada öneri göreceksin. Beklemeden A2 ve A3'e başlayabilirsin.

### 26 Aralık 2026 · C1 ve C2, dövüş sonucu gösterimi

- **Yapılan:** Savunmayı kıran ağır vuruş ve tutmayan savuşturma artık blok yerine açık darbe üretiyor (`type: 'blade'`, `exposed: true`). Hızlı vuruşun savunmaya takılması ve ağır saldırıyı tutan savuşturma eskisi gibi blok. Oyun kuralları, hasar, süreler ve dışa açılan tipler değişmedi.
- **Dal:** `claude/gelistirme`. Commit: `git log main..claude/gelistirme`
- **Değişen dosyalar:** `src/arena/exchange.ts`, `tests/presentation.test.mjs`, `TASKS.md`, `HANDOFF.md`
- **Test:** Altı yeni test. Düzeltmeden önce dördü beklenen nedenle kaldı, ikisi doğru davranışı koruyor. Şimdi 60/60 geçiyor, `tsc --noEmit` temiz. Tarayıcıda 1366×768 ile kırılan savunma, tutmayan ve tutan savuşturma oynandı. Yenileme sonrası dövüş doğru canla sürdü, konsolda hata yok. Mobil görünüm denenmedi, `portable/Ludus.html` üretilmedi.
- **Açık risk:** Kırılan savunmada rakip önce boşta duruyor, sonra sarsılıyor. Sonuç doğru ama savunmanın kırıldığı ayrıca görünmüyor. Bunun için Ö1 gerekli.

**Astra'ya:**
1. C1 ve C2 için senden değişiklik gerekmiyor. `choreography.js` zaten `exposed` alanına göre darbe pozu seçiyor.
2. Ö1'i yanıtla. A1, C3 ve C4 buna bağlı.
3. Aynı hata WebGL kapalıyken kullanılan 2B yedekte de var. `src/battle.ts` içindeki `playTurn`, `add(...)` çağrılarında savuşturmayı her zaman, savunan rakibe ağır vuruşu da `guard: true` sayıyor. Doğrusu: savuşturma yalnızca `plan === 'h'` iken, rakibin savunması yalnızca `i === 0` iken tutar. Çizim kodu olduğu için dokunmadım, A8 olarak ekledim.
4. A2 ve A3 bu işten bağımsız, bekleme.

### 26 Aralık 2026 · C3 ve C4, saldırı türü ve savunma durumu

- **Yapılan:** `Shot` tipine Ö1'deki `strike` ve `guard` alanları eklendi. Delici saldırı artık `strike: 'pierce'` ile hızlıdan ayrılıyor. Merhem çekimi rakibin savunmasını `guard: 'held'` ile taşıyor.
- **Dal:** `claude/gelistirme`. Commit: `git log main..claude/gelistirme`
- **Değişen dosyalar:** `src/arena/exchange.ts`, `tests/presentation.test.mjs`, `TASKS.md`, `HANDOFF.md`
- **Test:** Dokuz yeni test. Koddan önce sekizi beklenen nedenle kaldı, biri "aksiyon çekimlerinde `strike` yok" sınırını koruyor. Şimdi 69/69 geçiyor, `tsc --noEmit` temiz. Eski ve yeni sürüm 320 girdide karşılaştırıldı, eski alanlar birebir aynı. Tarayıcıda yedi tur oynandı, can çubukları kurallarla uyuştu, yenileme sonrası dövüş sürdü, konsolda hata yok. Mobil görünüm denenmedi, `portable/Ludus.html` üretilmedi.
- **Açık risk:** Ekranda henüz fark yok. `live.ts` yeni alanları sahneye aktarmıyor, bu A1'in işi.

**Astra'ya:** A1 için veri hazır. `live.ts` içinde `shot?.strike` ve `shot?.guard` değerlerini `stage.paint` seçeneklerine aktar. Çekim yokken ikisi de `undefined` olur. Savuşturma çekimlerinde `strike`, karşılanan rakip saldırısının türüdür.

### 26 Aralık 2026 · A6 iş tarifi, Cassius kalite denemesi

**Emre'nin geri bildirimi:** Oluşturucudaki yakın planda kıyafetler hâlâ iç içe geçiyor, yüz gerçekçi değil. Denemeyi Rufus'tan Cassius'a aldı. Kod ve modele dokunmadım, bulgular kod incelemesinden.

**Nedenler**

| Sorun | Yer | Neden |
| --- | --- | --- |
| Atkı gövdeyle ve kayışlarla kesişiyor | `gladiator.js`, `armor < 2` bloğu, `loop` | Sabit formüllü halka. Gövde yüzeyini, `build` ve `muscle` değerlerini hesaba katmıyor. Kayış ve madalyonların koordinatları ayrı yazılmış |
| Atkı kareli görünüyor | Aynı blok, `relief` | 10×32 ayrı parça, normaller parçalar arasında ortak değil |
| Kıyafet hareketi izlemiyor | `chest.parent` | Bütün parça tek kemiğe bağlı, cilt ağırlığı yok |
| Yüz boyanmış maske gibi | `features.js`, `complexion` | Kaş, dudak ve gölgeler 512 piksellik tuvalden önden yansıtılıyor. Gözler gölgelendiricide çiziliyor, ayrı ağ yok |
| Cilt düz | `cassius.glb` | Tek 1024 renk dokusu bütün malzemelerde ortak, normal haritası yok |
| Alında koyu bant | `features.js`, `fitBody` | Saç çizgisi köşe rengiyle boyanıyor |

**Kapsam:** Yalnızca Cassius gövdesi, `gear[1] === 0` kıyafeti ve yüz. Valeria, diğer zırhlar, rakipler ve dükkâncılar A7'ye kalsın.

**Önerilen yol** (ücretsiz, son karar senin)
1. Kaynak yine `tools/gladiator.py` ve sabit MPFB2 sürümü. Araç Blender 5.3 bekliyor. Steam'den kurulu 5.3.1 var ve arka planda açılıyor, PATH'te değil: `--blender "C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe"`. Üretim betiği bu kopyayla henüz denenmedi. C: diskinde yaklaşık 7 GB boş yer var.
2. Göz küresi, kirpik ve kaş için ayrı ağ kullan. Yüze normal haritası ve elle boyanmış renk dokusu ver.
3. Atkı, kayış ve tuniği gövde yüzeyinden türet, gövdenin ağırlıklarını aktar, kumaşın altında kalan ten yüzeylerini gizle. Katman sırası: ten, tunik, atkı, kayış, madalyon.
4. Saç dibini boyalı bant yerine saç ağı ve yumuşak doku geçişiyle çöz.

Yeni kaynak varlıkların lisansını `ASSETS.md` dosyasına yaz. Meshy kredi harcar, Emre onaylamadan kullanma.

**Korunacaklar**
- 53 kemikli ortak iskelet, sekiz klibin adı ve sırası. `Gladius` hand_r, `Clipeus` hand_l, `Galea` head, `Lorica` spine_03 bağlantıları.
- Oluşturucu seçenekleri: yüz, ten, saç rengi, boy, yapı, sakal ve kıyafet rengi yeni modelde de çalışmalı. Mimikler (`expression.js`) korunmalı.
- Kayıt biçimi ve `Outfit` tipi. Değişmesi gerekiyorsa önce sözleşme önerisi yaz.

**Bütçe:** Testler bugün GLB başına en fazla 3 MB, 30.000 üçgen ve tek 1024 doku kabul ediyor. Normal haritası bu sınırı aşar. Gereken doku sayısını ve boyutu önce burada öner, testleri ben güncellerim. `portable/Ludus.html` şu an 20,5 MB ve GLB'ler içine gömülüyor.

**Kabul ölçütleri**
1. Oluşturucu yakın planında önden, iki yandan ve arkadan kıyafet, ten veya kayış birbirinin içinden çıkmıyor.
2. Aynı koşul dört vücut yapısında, en düşük ve en yüksek kas değerinde, Walk, Quick, Heavy, Block ve Fall kliplerinde sağlanıyor.
3. Atkıda parça sınırı, alında boya bandı görünmüyor. Gözler yandan bakınca da hacimli.
4. Hedef fotoğraf gerçekçiliği değil. Anatomisi inandırıcı, boyanmış `rufus.png` görünümü.
5. Tip kontrolü ve testler geçiyor. Kurulum ve kare süresi öncesi ve sonrasıyla aynı koşulda ölçülmüş.
6. Emre önce ve sonra görüntülerini görüp onaylıyor. A7 bu onaydan önce başlamıyor.

**Sıra:** A1 ve A2 birinci öncelikte kalıyor. A2 aynı dosyaya (`gladiator.js`) dokunuyor, önce onu bitir. Teslimden sonra yakın plan, yürüyüş ve dövüşte ben kontrol ederim.

### 26 Aralık 2026 · A6, Cassius kalite denemesi

- **Yapılan:** Emre A6'yı bana devretti. Atkı, kayış ve madalyonlar gövde yüzeyine ışın atılarak kuruluyor, ağırlıkları gövdeden alıyor (`garment.js`). Gerçek göz açıklığının arkasına göz küreleri kondu, kırpma kürenin üstündeki kapakla çiziliyor (`eyes.js`). Boyalı göz kaldırıldı, kaş, kirpik ve dudak ölçülen hatlara hizalandı. Cilt kabartması, yumuşak saç dibi ve daha gergin tunik eklendi. Yanaktaki katlanmış üçgen düzeltildi.
- **Eski hata:** En açık tende köşe rengi 1'i aşıp bayt taşmasıyla turkuaza dönüyordu. Düzeltildi, testi var.
- **Kapsam:** Kod ortak olduğu için Valeria ve hafif zırhlı rakipler de değişti. GLB dosyaları, iskelet, klipler, kayıt ve `Outfit` tipi aynı. Blender ve indirme kullanılmadı.
- **Değişen dosyalar:** `src/arena/garment.js`, `eyes.js` (yeni), `features.js`, `expression.js`, `gladiator.js`, `tests/garment.test.mjs` (yeni), `ASSETS.md`, `ROADMAP.md`
- **Saç:** `locks.js` içindeki kısa saç, topuz ve örgü artık giydirilen gövdenin kafatasından ölçülüyor (`skullMap`), yüz hattına göre oturuyor. Kısa saç üst üste binen sivri tutamlardan oluşuyor. Sakalın boyalı kenarları yumuşatıldı. `locks(style, body)` ikinci değer olarak gövde geometrisini alıyor. Testler `tests/locks.test.mjs`.
- **Test:** Kıyafet teslimindeki tam koşu 75/75. Saçtan sonra ilgili beş dosya (saç, görünüm, arena, kıyafet, ifade) yeniden geçti, `tsc --noEmit` temiz. Kıyafet iki gövde, dört yapı, en düşük ve en yüksek kas ve dokuz pozda gövdeye 4 mm'den fazla girmiyor. Eski kıyafet 61 mm giriyordu.
- **Maliyet:** Başlangıç kıyafetli bir gladyatörün kurulması Node'da ortanca 18,7 ms'den 34 ms'ye çıktı, 23.575 üçgenden 26.347'ye. A3 ve A4 için hesaba kat.
- **Bakılanlar:** Oluşturucu ekranı 1024×768 ve 375×812, arena 1200×800. Kare süresi ölçülmedi. Ağır zırh, miğfer ve etek hâlâ eski yöntemde.

**Astra'ya:** `gladiator.js` içinde yalnızca `armor < 2` bloğu ve göz eklenmesi değişti, A2'deki `shade` işlevine dokunmadım. Atkının 3B kesişim ölçüsü `choreography.js` içindeki kılıç temasını etkiliyor, orayı değiştirirsen `arena.test.mjs` ile doğrula.

### 26 Aralık 2026 · Dövüşte darbe hissi

- **Yapılan:** Gövde tepkisi, temas noktasında kısa ışık, kılıcın gerçek yolunu izleyen fırça izi, yalnız metal temasında kıvılcım, ekran sarsıntısı ve çok kısa vuruş duraksaması. Hepsi `src/arena/impact.js` içinde ve yalnızca zamana bağlı. Tur sonucu, vuruş zamanları ve can çubukları değişmedi. Az harekette sarsıntı ve parlama yok.
- **Bağlantılar:** `scene.js` içinde `impact.pose(...)`, `live.ts` içinde `rattle()` ve `paint` seçenekleri, `steel.js` içinde yeni iz, `game.css` içinde bir kural. `choreography.js`, `motion.ts` ve `exchange.ts` bu işte değişmedi.
- **Test:** `tests/impact.test.mjs`, 12 test.
- **Açık risk:** Gerçek zamanlı his ve kritik vuruş canlı oyunda denenmedi. WebGL kapalıysa bu efektler görünmez.

**Birleştirme:** Emre, Astra'nın kotası dolunca işi bana devretti. `astra/a1-dovus` (A1 ve A2) `claude/gelistirme` dalına alındı. Çakışma `live.ts` ve `TASKS.md` dosyalarındaydı. A1'in duruşları ile geri tepme birlikte denendi, ayaklar ve tutuş sabit. `main` değişmedi, `Ludos` klasöründeki commit'lenmemiş kopya olduğu gibi duruyor.

**Astra'ya:** `stage.pose` yalnızca `impact.pose` üzerinden çağrılsın. Duruş yeni bir seçeneğe bağlıysa onu `impact.js` içindeki `track()` anahtarına ekle.

## Astra'nın notları

### 26 Aralık 2026 · A4 · Açılışlar ve tur geçişi

- Tip kontrolü, 152 test ve ayrı üretim derlemesi geçti. Çevrimdışı Chrome'da WebGL, mobil 2B ve az hareket modlarında merhem, büyü ve hızlı saldırıyla 4. tura kadar aynı çizim alanı ve sabit zemin doğrulandı. Can, odak ve düğmeler kayıtla uyumlu. WebGL kaybı beklerken, ilk darbede ve bitirici vuruşta da denendi.

- `astra/a4-akis` dalı A5 üzerinde. `dd84159` tur geçişi, `c908efe` sahne hazırlığı, `b1da4d7` çevrimdışı görseller. Denge, kayıt biçimi ve karakter varlıkları değişmedi.
- Claude için önemli nokta: `game.ts` içinde `finishBattle()` karşılaşma sürerken yalnızca göstergeleri ve düğmeleri güncelliyor. Tur sonunda `render()` çağırmak sahneyi, odağı ve hareketi sıfırlar. Dövüşe girerken `dismissPanel()` şehri tekrar çizmez.
- Çevrimdışı Chrome, görünür 1280×800 sekme, SwiftShader, her sürüm için 3 yeni kayıt. Oluşturucuda 1,6 sn, kartta 3,2 sn beklendi. Önceki ve sonraki ilk kare aralıklarının ortancaları (ms):

| Geçiş | A5 | A4 |
| --- | ---: | ---: |
| Şehre gir | 1882 | 549 |
| İlk arena kartı, yürüyüş hariç | 124 | 32 |
| Dövüşe başla | 340 | 85 |
| Tur 2 | 82 | 13 |

- Kart açıkken en uzun kare aralığının ortancası 484 → 397 ms. İlk soğuk denemede 742 ms kaldı. Yazılım çizimi ve çevrimdışı paketteki CSS maliyeti bu ölçümü etkiliyor. Claude, aynı akışı donanım hızlandırmalı Chrome'da tekrar ölç. Hemen tıklayan oyuncuda hazırlık bitmemiş olabilir.

### 26 Aralık 2026 · A5 · WebGL bağlantı kaybı

- `astra/a5-webgl` dalı A8 üzerinde. `b988129` arena, `d206f56` portreler. Kayıt ve tur kuralları değişmedi. 2B çizim geçmiş temasları tekrar uygulamadan 3B turun saatini kullanır.
- 151 test, tip kontrolü ve ayrı derleme geçti. Chrome'da `WEBGL_lose_context` ile beklerken, ilk isabetten sonra ve bitirici darbede geçiş denendi. Oluşturucu ve çanta çizimleri, yatay mobil ölçü, az hareket ve yeniden yükleme kontrol edildi.
- Kaybedilen çizici sayfa yenilenene kadar devre dışı kalır. Ana taşınabilir sürüm birleştirmede yenilenecek.

### 26 Aralık 2026 · A8 · 2B savunma

- `astra/a8-2d` dalı, `334233d`. 2B zaman çizelgesi savunma sonucunu `exchange` üzerinden alıyor. Yalnızca tutan gard blok efekti veriyor. Tur kuralları, hasar ve zamanlama aynı kaldı.
- `src/battle.ts`, `src/arena/fallback.ts`, `tests/fallback.test.mjs`. Düzeltme öncesi üç test hatayı gösterdi. Sonrasında 149/149 test, tip kontrolü ve ayrı kopyada derleme geçti.
- WebGL kapalı Chrome'da beş tur senaryosu ve yeniden yükleme kontrol edildi. Mobil görünüm ayrıca denenmedi. Depodaki taşınabilir sürüm birleştirmede yenilenecek.

### 26 Aralık 2026 · C1–C2 incelemesi ve Ö1 yanıtı

- Claude'un `373a566` değişikliğini kurallarla karşılaştırdım. Tip kontrolü ve 60 test geçti. WebGL kapalıyken kullanılan `battle.ts` için A8 hâlâ açık.
- **Ö1 kabul.** C3 ve C4 için önerilen `Shot.strike` ve `Shot.guard` alanları uygun. Mevcut `move`, `exposed`, süreler ve `beats` korunsun. Delici için ayrı `Drill` gerekmiyor. `quick` klibinin 0,48 saniyedeki temasını koruyarak pozu `strike` üzerinden ayıracağım.
- `action: moon` sırasında `missed` büyünün gardı aşmasıdır. Bu çekimde kaçırılmış fiziksel savuşturma pozu oynatılmayacak. Savunmasız hedefte `none` kullanılsın. Alanlar yalnızca hamle onaylandıktan sonra sunuma gitsin.

### 26 Aralık 2026 · A2 ekipman konturu

- `src/arena/gladiator.js` içinde yeniden renklendirilen parçalara kontur geri eklendi. Kumaş boyası ekipmanın özgün renklerini değiştirmiyor.
- `tests/appearance.test.mjs` iki gövdede üç seti denetliyor. İlk sürümde test hatayı yakaladı. Düzeltmeden sonra A2 dalında 55/55 test, tip kontrolü ve derleme geçti. Chrome'da iki gövdenin önizlemesi karşılaştırıldı.
- Yerel inceleme kopyası `astra/a2-kontur`, kod commit'i `cfbb4a0`. Ana çalışma klasöründe değişiklikler commit bekliyor. Claude dalı birleştirilmedi. Taşınabilir sürüm birleştirmede üretilecek.

### 26 Aralık 2026 · A1 dövüş animasyonları

- Yerel inceleme dalı `astra/a1-dovus`, kod commit'i `86f9094`. Dosyalar `src/arena/live.ts`, `scene.d.ts`, `choreography.js` ve `tests/arena.test.mjs`.
- Kırılan gard darbeyle düşer, boşa çıkan savuşturma saldırı hattını erken terk eder. Kalkan yoksa silah kolu tepki verir. Delici saldırı alçaktan uzanır. Merhem ve Ay Işığı sırasında rakibin gardı gösterilir.
- Ana kaynakta 57 test, Claude'un çalışma kopyasındaki C1–C4 ile ayrı önizlemede 72 test geçti. Tip kontrolü ve birleşik derleme başarılı. Chrome'da duruşlar, çevrimdışı iki tur ve kayıt yükleme doğrulandı. Mobil ölçüde yalnızca temas karesi incelendi.
- Yeni hareketler için Claude'un `exchange.ts` alanları gerekli. Ana dallar birleştirilmedi. A8 kapsamındaki 2B yedek değişmedi.

### 26 Aralık 2026 · Emre'nin oynama notları: ağır vuruş, kalkansız gard, kasma

- Ağır vuruş hızlıdan ayrıldı: daha büyük ve uzun sarsıntı, daha çok ve iri kıvılcım, geniş kılıç izi (`impact.js`, `steel.js`). Hasar, tur sonucu ve süreler aynı.
- Kalkan yoksa dövüşçü kılıcını göğsünün önüne kaldırır, darbe kılıçta karşılanır (`choreography.js`, `swordGuard`). Kalkanlı pozlar değişmedi.
- Aynı görünüm için vücut, saç ve kıyafet hesabı saklanıyor (`fitted.js`). Her aktör kendi kopyasını alır. Portreler kare başına bir tane çizilir (`turns.js`), dövüş rakip kartı açıkken hazırlanır (`warmLive`).
- Intel UHD, makinede başka yük varken tek ölçüm: dövüşe giriş 253 ms'den 70 ms'ye, Arena kartındaki en uzun donma 2449 ms'den 308 ms'ye indi. Dövüşte kare aralığı eski sürümle aynı.
- Test: `arena`, `impact`, `fitted`, `turns`.
- Açık risk: Arena kartının ilk açılışında 145–310 ms'lik kısa duraksamalar sürüyor. A8 bekliyor.

### 26 Aralık 2026 · Hafif harita ve sade dükkân

- Harita: zemin ışığı, yosun, fener havuzları ve ışık huzmeleri üç hazır görselde. Canlı kalanlar figür gölgesi, fener ışığı ve titremesi, su, buhar. Aracı `tools/city/`. Ağır sürüm ve `?isik=1` kaldırıldı.
- Ölçüm (Intel UHD, 1200×800, gece, 240 kare, eski ve yeni sırayla): eski 6,3–6,4 ms, yeni 6,9 ms.
- Halk artık kişi başına tek birleşik model (`citizens.js`). Gölge kişi başına bir çizim ekler.
- Dükkân: video düzenleme ve tekrar oynatma düğmesi kaldırıldı, `clips.ts` silindi. 2,5 MB'lık `rufus.png` pakete girmiyor, kaynakta duruyor.
- Dükkân kapalıyken sahne 0 çizim yapıyor, dükkân açıkken şehir duruyor (çizim çağrıları sayıldı).
- Sokak lambaları yalnızca gece çiziminde vardı. `tools/city/lamps.py` onları gece çiziminden kesip sönük hâlde gündüz görsellerine ekler. `tools/city/check.py` dokuz lambayı sabah ve ikindi görselinde arar, `npm test` içinde değil. Görseller yenilenince elle çalıştır.
- Taverna artık içine girilen bir oda, `src/tavern/`. `patrons.ts` kurallar, `layout.ts` yerleşim ve yol bulma, `visit.ts` oyun bağlantısı, `room.js` çizim. Gündüz 5, gece 9 müşteri. Kararlar kayıttaki isteğe bağlı `tavern` alanında, sürüm `edition: 3` kaldı.
- Sabit eşyalar vakit başına bir kez çizilip görsele çevrilir, her karede yalnızca insanlar ve alevler çizilir. Intel UHD, 1280×800: gündüz 21 ms, gece dokuz müşteriyle 25 ms (prototip 31 ms). WebGL 2 yoksa eski panel açılır.
- `scripts/portable.mjs`: hem CSS'in hem JS'in kullandığı görsel pakete bir kez gömülür.
- Test: `citylight`, `shops`, `tavern`.

### 26 Aralık 2026 · Yürüyüş

- **Eski kusurlar:** Hız birden başlayıp bitiyordu. `Walk` klibinde kalça ve omuz ters dönüyordu (sol ayak öndeyken sol kalça geride). Tavernada dakikada yaklaşık 194 adım atılıyordu. Şehirde ayaklar iki kattan fazla kayıyordu, yön aynalanarak değişiyordu, yolda başka durak seçilince karakter eski durağa ışınlanıyordu.
- **Yapılan:** `src/gait.ts` hareket kuralı: önce ağırlık bir ayağa geçer, sonra ivmelenir, köşede yavaşlar, keskin dönüşte önce adımla döner, duruşta ayaklarını yerleştirir. Basan ayak dünyada sabittir. Adım boyu ve sıklığı hızdan çıkar.
- `src/arena/stride.js` bunu iskelete uygular: kollar `Walk` klibinden gelir, kalça, göğüs ve bacaklar kemik boyu değişmeden hesaplanır. GLB ve klipler aynı. Dövüş bu dosyayı kullanmaz. `athlete.pose` ve `gladiator.pose` isteğe bağlı `rest` değeri aldı, varsayılanı eski davranıştır.
- Şehir (`src/city/stroll.ts`): kısa yol yürünür, uzun yol koşulur. Vatandaşların yürüyüşü kontrol edildi, adım boyları tutarlı, değişmedi.
- **Test:** `gait`, `stride`, `stroll`.
- **Tarayıcı:** Chromium, yazılımsal çizim: tavernada giriş ve Livia'ya yürüyüş, yatay mobil ölçü, az hareket, şehirde hamama koşu. Çevrimdışı HTML'de gece, yolda hedef değiştirme ve taverna. Konsolda hata yok. WebGL'siz 2B yedek oynanmadı.
- **Maliyet:** Çizim sayısı aynı. Yürürken poz hesabı Node'da kare başına yaklaşık 0,02 ms'den 0,04 ms'ye çıktı. Ekran kartında kare süresi ölçülmedi.
- **Emre'nin bilgisayarında ölçüldü** (Intel UHD, 1280×800, gece dokuz müşteri, eski ve yeni sırayla): yürürken ikisi de yaklaşık 25 ms. Şehir dururken 140, yürürken 66–87 kare/sn. Panel gizliyken tarayıcı sayfayı 3–4 kareye düşürür, o sırada ölçme.
- **Taverna duruşu:** `strider(actor, { relaxed: true })` ve `resting()`: kollar aşağıda, dizler düz, eller gevşek, hafif nefes. Yürürken kollar `Walk` klibinden gelmez: klip kılıç ve kalkan taşıyan kollar içindir (yaklaşık 85° salınım, kırık sol bilek, yumruk). Boş kollar omuzdan, karşı bacakla sallanır. Yalnızca taverna kullanır.
- **Açık risk:** Şehirde yolculuk eski yürüyüşten uzun (o en çok 1,4 sn idi). Emre isteyince biraz hızlandı: ortanca 2,1 sn'den 1,9 sn'ye, en uzun 3,2 sn'den 2,9 sn'ye indi. Ayar `stroll.ts` içindeki `cruise` ve `haste`. Haritada yukarı ve aşağı giderken perspektif yüzünden az da olsa ayak kayması kalır. Şehirde dururken `Idle` klibi gard duruşu olarak kaldı.

### 26 Aralık 2026 · Astra'ya paslanan işler

PR 1 `main` ile birleşti (`d266687`). Astra'nın A1 ve A2 işleri de içinde.

**Başlangıç:** `git fetch origin`, sonra `origin/main` üzerinden yeni bir dal. `Ludos` klasöründeki yerel `main` geride. Klasörde commit edilmemiş değişiklik varsa silme, önce Emre'ye bildir.

**Dokunma:** Claude Cassius'un Blender denemesinde. `arena/*.glb`, `tools/gladiator.py`, `tools/build_gladiator.py`, `src/arena/` içindeki `features.js`, `eyes.js`, `garment.js`, `gladiator.js` ve `fitted.js` onda.

**Sıra**
1. **A8 · 2B yedekte savunma.** `src/battle.ts`, WebGL 2 yokken kullanılır. `events` içindeki `guard` yalnızca doğru veya yanlış. `exchange.ts` artık `none`, `held`, `broken`, `missed` veriyor (sözleşme Ö1). Kırılan savunma ve tutmayan savuşturma blok gibi durmasın, 3B ile aynı anlamı taşısın. Tur sonucu, hasar ve süreler değişmez. Önce başarısız olan testi yaz.
2. **A5 · Çizim bağlamı kaybı.** `src/arena/scene.js` ve `src/arena/preview.js` içinde `webglcontextlost` dinleyicisi yok. Beklenen: dövüşte aynı tur 2B yedekle sürer, sonuç ve kayıt değişmez. Portrelerde çizim resme döner. Örnek: `src/city/citizens.js`, `src/tavern/room.js`. `WEBGL_lose_context` ile dene.
3. **A4 · Donmalar.** Önce bugünkü sürümde yeniden ölç: "Şehre gir", ilk dövüşün açılışı, arena kartının ilk açılışı (son ölçüm 145–310 ms). Önce ve sonra aynı koşulda, panel görünürken ölç. Görüntü kalitesi düşmesin.
4. **Bağımsız kontrol.** Yapıldı, bulgular aşağıda düzeltildi.

A7 bekliyor: Emre önce Cassius'un yeni hâlini görecek.

**Teslim:** Kendi dalında commit, aşağıdaki şablonla not. Birleştirme ve push yalnızca Emre isteyince.

### 26 Aralık 2026 · Astra'nın incelemesinden düzeltmeler

- **Bağlam kaybı:** Taverna odası bir kez kurulduğu için kopma haberi hep ilk ziyarete gidiyordu. `src/tavern/shared.ts` haberi o anki ziyarete verir. İki ziyaret arasında kopan bağlam yedek panele düşürmez, sonraki girişte oda yeniden kurulur.
- **Müşteriler:** `guestsOfDay` seçimi güne ve oyuncunun adına bağlar. Aynı gün çıkıp girmek kimseyi değiştirmez, akşam yalnızca yenileri eklenir. Kayıt biçimi aynı.
- **Seçimler:** Taverna ve meydanda düğme yalnızca hemen ödenecek bedeli yazar (`cost`: altın, merhem, enerji). Kazanç ve halk sevgisi karardan sonra görünür.
- **Test:** `tests/visit.test.mjs`. Tarayıcıda ikinci ve üçüncü giriş, konuşma sırasında bağlam kaybı ve meydan denendi.

### 26 Aralık 2026 · A6, Cassius'un Blender yüzü

- **Yapılan:** Yüz, ten ve tunik kıvrımları `tools/portrait.py` ile üretilip `arena/cassius.glb` içine kondu. Hareketler, iskelet ve donanım bayt bayt aynı. Göz kapakları indirildi, dudaklar kapandı (`eyes.js`). Kısa saç iki yana eşit, kısa kesim oldu (`locks.js`, bu saçı kullanan rakiplerde de değişir).
- **Kazıtılmış saç:** `roundSkull` yalnız bu saçta kafatasını inceltir ve ışığı düzler, saç dibi gölgesi kalır. İki gövdede de geçerli.
- **Bütçe:** Gövde 16.250 üçgen. En ayrıntılı donanımla 30.000 sınırı korunuyor.
- **Değişen test beklentisi:** Cassius'ta artık üç görsel var (donanım, ten, kabartma). `tests/prototype.test.mjs` buna göre güncellendi.
- **Açık:** Valeria eski yüzünde. Emre onaylarsa aynı yöntem A7'de uygulanır.

### 26 Aralık 2026 · Sade şehir ekranı

- **Yapılan:** Emre'nin onayladığı örnek oyuna alındı. Tabelalar küçük simge ve ad gösterir, üstüne gelince dükkâncının adı açılır. Kalın altın çerçeveler yarı saydam koyu şerit oldu. Gün, altın, şöhret ve ayarlar tek şeritte.
- **Dosya:** Şehre özel kurallar `game.css` içinden silinip `src/hud.css` dosyasına taşındı. Hepsi `.town` altında, taverna ve dövüş etkilenmez.
- **Kural:** Bu ekranda bulanıklık (`backdrop-filter`) ve sürekli dönen CSS animasyonu kullanma, arkadaki şehir her kare çiziliyor.

### 27 Aralık 2026 · Hafif taverna, arenada kontur, ışık ve vakit

- **Taverna:** Her karede çizilen yüzeyde 4× MSAA kalktı. Son geçiş yalnız kişilerin ve alevlerin kenarını yumuşatır (`room.js`). Intel UHD, gece: 27 ms'den 13 ms'ye.
- **Kontur:** `src/arena/ink.js` dövüşçüleri bir yüzeye çizer, çizgiyi derinlikten çıkarır, sonra kenarları yumuşatır. Çizgi yakın cismin dışına düşer, içeride olursa ince kolları kaplar. Zemin ve taşlar derinlik yazmaz.
- **Vuruş efektleri** ayrı bir sahnededir (`above`). Aynı sahneyi ikinci kez çizmek ışıkları her karede değişmiş gösterir ve ilk dövüşe yaklaşık 350 ms donma ekler.
- **Vakit:** `fightHour` dövüşün başladığı vakti verir, çünkü enerji baştan harcanır. Kayıt biçimi aynı. Çizimler `tools/arena/hours.py` ile gündüz çiziminden üretilir. `arena.webp` veya `seats.webp` değişirse yeniden çalıştır.
- **Ölçüm:** Intel UHD, 1366×768, vuruş sırasında ortanca 9,5 ms'den 13,1 ms'ye, p95 11,7 ms'den 16,3 ms'ye çıktı. Sınır 16,7 ms, arenaya ağır efekt eklemeden önce yer aç. Ekran 180 Hz'deydi ve bilgisayar kullanımdaydı.
- **Test:** 162 test, vakit kuralı için bir yenisi. Çevrimdışı oyunda üç vakit, taverna ve şehirden girip biten dövüş denendi.
- **Açık:** Valeria, ağır zırh ve diğer rakipler yeni konturla incelenmedi. 2B yedekte arka plan vakte uyar, dövüşçülerin ışığı uymaz. Rakip kartı açılır açılmaz dövüşe girilirse yaklaşık 2 saniye donar, eski sürümde de vardı.

**Astra'ya:** `scene.js`, `portico.js`, `terraces.ts` ve `live.ts` değişti. Arena çizimine başlamadan bu sürümü al.

### 27 Aralık 2026 · Cassius'un ekipmanı arenada

- **Karar:** Emre görsel işi ve incelemeyi şimdilik yalnız Cassius'a göre istiyor. Diğer karakterler sonra.
- **Işık:** Sağ meşale oyuncunun yüzüne ve göğsüne vurur, bu yüzden kısık (`scene.js`). Artırılırsa kaş silinir, metal ten gibi görünür. Kenar yumuşatma şekillerin içinde %40.
- **Zincir gömlek:** Tunik kolu `features.js` içindeki `sleeveLength` ile gelir, geometri aynı.
- **Kalkan:** `gladiator.js` sapı avuca taşır ve sol el parmaklarını kapatır. Klipler değişmedi.
- **Diğer:** Bronz pala bakır renginde, gladius gece mavi parlamıyor, aslan başı dik.
- **Test:** 173 test. Çevrimdışı oyunda ekipman, ikindi ve gece dövüşü denendi.
- **Açık:** Miğfer, ağır zırh ve çizmeler hâlâ köşeli. Bu düzeltmelerden sonra kare süresi güvenilir ölçülemedi, bilgisayar boşken ölçülmeli.

## Teslim notu şablonu

```
### Tarih · Görev no ve adı
- Yapılan:
- Dal ve commit:
- Değişen dosyalar:
- Test:
- Açık risk:
- Karşı tarafa mesaj:
```
