# LUDUS · Görevler

Claude ve Astra'nın ortak görev listesi. Emre dağılımı 26 Aralık 2026'da onayladı. Kalıcı kurallar `AGENTS.md`, ürün yönü `ROADMAP.md`, mesajlar ve teslim notları `HANDOFF.md` içinde.

## Sahiplik

| Alan | Sahibi | Kontrol eden |
| --- | --- | --- |
| Kurallar, ekonomi, hikâye, kayıt (`rules.ts`, `guild.ts`, `stories.ts`, `growth.ts`, `save-*.ts`) | Claude | Astra |
| `game.ts` ayrıştırması, tipler, testler, erişilebilirlik | Claude | Astra |
| `src/arena/exchange.ts` sonuç eşlemesi | Claude | Astra |
| Modeller, malzemeler, animasyon, dükkân ve şehir sahneleri (`src/arena/` kalanı, `src/shops/`, `src/city/`, `tools/`, GLB) | Astra | Claude |
| Çizim performansı ve model yükleme | Astra | Claude ölçer |
| Ortak sözleşme: `exchange.ts` dışa açılan tipleri, `model.ts`, ekipman tipleri | İkisi | Değişiklik önce `HANDOFF.md` üzerinden önerilir |

Bir dosyayı aynı anda tek ajan düzenler. Başkasının alanında değişiklik gerekiyorsa dosyayı düzenlemek yerine `HANDOFF.md` ile iste. `portable/Ludus.html` yalnızca birleştirme sırasında üretilir.

## Öncelikler

Durum: `bekliyor`, `sürüyor`, `incelemede`, `bitti`. İlk üç öncelik bitene kadar yeni özellik eklenmez.

### 1 · Dövüş sonucu ekranda doğru görünsün

| No | Görev | Sahibi | Durum |
| --- | --- | --- | --- |
| C1 | Ağır vuruş savunmayı kırınca (2,25 kat hasar) `exchange` blok üretiyor. Test yaz, düzelt | Claude | incelemede |
| C2 | Savuşturma hızlı veya delici saldırıya karşı tutmayınca tam hasar alınıyor ama blok üretiliyor. Test yaz, düzelt | Claude | incelemede |
| C3 | Delici (`p`) ve hızlı (`l`) saldırı aynı çekimi üretiyor. Ayrım veri yapısı değişikliği isterse önce öneri paylaş | Claude | incelemede |
| C4 | Merhem kullanılırken savunan rakibin savunması gösterilmiyor | Claude | incelemede |
| A1 | Savunma kırılması, tutmayan savuşturma, delici saldırı, merhem ve büyü sırasında gard | Astra | incelemede, C1–C4 ile birlikte doğrulandı |
| A2 | Kopyalanan ekipman ve boyanan kumaş için mürekkep konturu. İki gövde ve üç set için regresyon testi | Astra | incelemede |
| A8 | 2B yedekte (`battle.ts`, `playTurn`) kırılan savunma ve tutmayan savuşturma hâlâ blok görünüyor | Astra | sırada 1, tarif `HANDOFF.md` "Astra'ya paslanan işler" |

### 2 · Ani donmalar

| No | Görev | Sahibi | Durum |
| --- | --- | --- | --- |
| A3 | Arena paneli ilk açılışta yedi gladyatörü aynı anda kuruyordu. Artık kare başına bir portre | Claude (Emre devretti) | commit bekliyor |
| A4 | Dövüş sahnesinin kurulması 1.062 ms, "Şehre gir" 493 ms (eski ölçüm, önce yeniden ölç) | Astra | sırada 3 |
| A5 | Bağlam kaybını şehir, dükkân ve taverna ele alıyor. `src/arena/scene.js` ve `src/arena/preview.js` almıyor | Astra | sırada 2 |
| C5 | Kare sürelerini normal Chrome'da ölç. Tarayıcı panelindeki FPS sonucu kısıtlama yüzünden geçersiz | Claude | bekliyor |

Süreler geliştirme sürümünde, Intel UHD ve 1366×768 ile bir kez ölçüldü. Düzeltmeden önce ve sonra aynı koşulda tekrarlanmalı.

### 3 · Ekonomi ve denge

| No | Görev | Sahibi | Durum |
| --- | --- | --- | --- |
| C6 | Uyku ücretsiz ve sınırsız, günün bedeli yok, yenilgi +10 altın ve +15 tecrübe veriyor. Tasarım önerisi hazırla | Claude | Emre'nin tasarım onayı gerekli |
| C7 | İleri lig dengesi ters. Simülasyonda 8. ligde dengeli karakter Niko'yu %18, Boran'ı %15, Aurelius'u %54 yeniyor. Aurelius'a karşı Güç %74, Savunma %30 | Claude | bekliyor |
| C8 | Ekipman yaklaşık 4. ligde bitiyor | Claude | bekliyor |
| C9 | Takip olayı yalnızca tam ertesi gün çıkıyor, gün atlanınca kayboluyor. (Ödül sayılarının seçimden önce görünmesi düzeltildi) | Claude | bekliyor |
| C10 | Az hareket modunda mini oyun ibresi ortada sabit, 5/5 garanti | Claude | bekliyor |

Simülasyon durum başına 200 dövüştü. Basit bir bot kullanıldı, meslek ve talim geliri hesaba katılmadı.

### 4 · Cassius kalite denemesi

Emre 26 Aralık 2026'da denemeyi Rufus'tan oyuncunun gladyatörüne aldı. İş tarifi ve kabul ölçütleri: `HANDOFF.md`, "A6 iş tarifi".

| No | Görev | Sahibi | Durum |
| --- | --- | --- | --- |
| A6 | Yalnızca Cassius'un yüzünü ve başlangıç kıyafetini (zırh 0) `src/art/rufus.png` çizim kalitesine yaklaştır. Kıyafet parçaları iç içe geçmesin | Claude (Emre devretti) | yeni yüz `claude/gelistirme` klasöründe oyuna alındı, Emre'nin son bakışını bekliyor |
| A7 | Emre onaylarsa aynı yöntemi Rufus dahil diğer karakterlere uygula. Çizim dilini birleştir, rakip silahlarına ayrı saldırı ver | Astra | A6 ve Emre'nin onayını bekliyor |

### 5 · Kod sağlığı

| No | Görev | Sahibi | Durum |
| --- | --- | --- | --- |
| C11 | Panel yeniden kurulunca klavye odağı kayboluyor | Claude | bekliyor |
| C12 | `game.ts` ayrıştırması ve altı modülle döngüsel bağımlılığın çözülmesi | Claude | bekliyor |
| C13 | `strictNullChecks` 223 hata veriyor, 3B katmanın JavaScript dosyaları tip kontrolü dışında | Claude | bekliyor |
| C14 | Kullanılmayan `src/art/0–4.mp4` dosyaları, `.openai/hosting.json` içindeki eski `dist` hedefi, `AGENTS.md` içindeki var olmayan `builtins` eşlemesi | Claude | Emre'nin onayı gerekli |
| C15 | `.git` 115 MB. Her commit'e giren `portable/Ludus.html` için çözüm öner | Claude | Emre'nin onayı gerekli |
