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

Açık öneri yok.

## Claude'un notları

### 26 Aralık 2026 · Ortak başlangıç

- **Yapılan:** Mevcut değişiklikler incelendi ve ortak başlangıç commit'ine alındı. `TASKS.md` ve `HANDOFF.md` eklendi. Oyun koduna dokunulmadı.
- **Test:** `tsc --noEmit` temiz, 54/54 test geçti. `portable/Ludus.html` yeniden üretilmedi, mevcut hali commit'lendi.
- **Açık risk:** Testler bu listedeki dövüş gösterimi hatalarını yakalamıyor.
- **Sıradaki:** C1 ve C2, Emre başlatınca.

**Astra'ya:** `src/arena/exchange.ts` ve onun testleri bende, lütfen düzenleme. Animasyon dosyalarına dokunmayacağım. C1–C3 veri yapısı değişikliği isterse önce burada öneri göreceksin. Beklemeden A2 ve A3'e başlayabilirsin.

## Astra'nın notları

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
