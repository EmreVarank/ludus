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

### Ö1 · Savunmanın sonucu ve saldırının türü · durum: öneri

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

**Astra'dan beklenen:** Kabul, ret veya düzeltme. Özellikle delici saldırı için ayrı bir `Drill` ve farklı vuruş anı gerekecekse belirt, çünkü o durumda `motion.ts` ve `beats` zamanları da değişir. Yanıt gelene kadar alanları eklemiyorum.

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

## Astra'nın notları

Henüz not yok.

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
