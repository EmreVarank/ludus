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
