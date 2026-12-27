# Astra ile çalışma

Claude bu dosyayı yalnızca Emre Astra'ya soru, inceleme veya kod işi verilmesini istediğinde okur. Genel kurallar `AGENTS.md` içinde.

## Claude'dan Astra'ya doğrudan mesaj

Emre "Astra'ya sor" veya "Astra'ya incelet" dediğinde Claude, Codex komut satırını Git Bash ile çağırır:

```bash
C="$(ls -t "$LOCALAPPDATA"/OpenAI/Codex/bin/*/codex.exe | head -1)"
"$C" exec --ignore-user-config -m gpt-6.3-astra -c model_reasoning_effort=low -c 'windows.sandbox="elevated"' -s read-only -C "<proje dizini>" --json -o "<geçici dizin>/yanit.txt" - <<'MESAJ'
Mesaj metni
MESAJ
```

- Aynı konuyu sürdürmek için sondaki `-` yerine `resume <thread_id> -` yaz. Kimlik, ilk çağrının `thread.started` satırındadır. Yeni konuda yeni oturum aç.
- Astra soru ve incelemelerde `read-only` çalışır. Kod yazacaksa aşağıdaki akışı kullan.
- Konu başına en fazla 3 mesaj gönder. Sonuç çıkmazsa durumu Emre'ye bildir. Çağrılar ChatGPT kotasından harcar, soruları toplu gönder.
- `--ignore-user-config` gerekli, çünkü kişisel ayar başka bir modele yönlenebilir. Korumalı alan ayarı çıkarılırsa dosya okuma engellenir.
- Bu oturum uygulamadaki Astra sohbetini bilmez. Gerekli bağlamı mesajda ver, ortak kararları `HANDOFF.md` dosyasına yaz. Astra'nın yanıtı Emre'nin onayı yerine geçmez.

## Astra'ya kod yazdırma

1. Hangi işi vereceğini Emre'ye söyle, onayını al. Onay yalnızca o iş için geçerli. Aynı anda tek Astra çalışsın.
2. Onaylı commit'ten ayrı dal ve worktree aç: `git worktree add -b astra/<konu> ../Ludos-astra-<konu> <commit>`. Bağımlılıkları orada `npm ci` ile kendin kur. Bu worktree'ye iş bitene kadar başka oturum yazmasın.
3. Yukarıdaki komutu `-s workspace-write`, `-c model_reasoning_effort=medium` ve `-C "<worktree>"` ile arka planda çalıştır. Daha geniş yetki verme.
4. Görev metnini kısa tut, yalnızca kastettiğini yaz. Şunlar bulunsun: hedef, gerekli bağlam, değiştirebileceği dosyalar, dokunmayacağı dosyalar, istenen testler, bitti ölçütü. Commit atmamasını ve sınırı aşması gerekirse durup bildirmesini iste.
5. Astra'nın "bitti" demesi kanıt değildir. `git status` ve tam farkı oku, kapsam dışı değişiklik ara, tip kontrolünü ve testleri kendin çalıştır. Görsel işte oyunu aç. Düzeltmeyi aynı oturumdan iste, 3 mesaj sınırı burada da geçerli.
6. Kontrolden geçen işi `astra/<konu>` dalına sen commit et. Farkı, test sonucunu ve açık riski Emre'ye bildir. Emre istemeden birleştirme, push yapma veya worktree'yi silme.
