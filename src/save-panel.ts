import { newGame, saves, s } from './rules';
import './save-panel.css';

const dialog = document.createElement('dialog');
dialog.className = 'save-panel';
dialog.setAttribute('aria-labelledby', 'save-title');
const picker = document.createElement('input');
picker.type = 'file';
picker.accept = '.json,application/json';
picker.hidden = true;
document.body.append(dialog, picker);

function download(text: string, filename: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function exportGame() {
  download(JSON.stringify(s, null, 2), 'Ludus-gun-' + s.day + '.json');
}
function chooseFile() {
  picker.value = '';
  picker.click();
}

type Action = [label: string, run: () => void, style?: string];
function show(title: string, description: string, actions: Action[]) {
  dialog.innerHTML = '<header><h1 id="save-title"></h1></header><article><p></p><footer></footer></article>';
  dialog.querySelector('h1').textContent = title;
  dialog.querySelector('p').textContent = description;
  const footer = dialog.querySelector('footer');
  for (const [label, run, style = 'quiet'] of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn ' + style;
    button.textContent = label;
    button.onclick = run;
    footer.append(button);
  }
  if (!dialog.open) dialog.showModal();
  footer.querySelector('button').focus();
}
function cancel() {
  if (saves.damaged !== null) showRecovery();
  else dialog.close();
}
function replace(text: string) {
  if (saves.replace(text)) {
    // Rebuild every controller from the same committed state, including an active fight.
    location.reload();
    return;
  }
  show(
    'Kayıt değiştirilemedi',
    saves.issue === 'changed'
      ? 'Kayıt başka bir sekmede değişti. Sayfayı yenileyip tekrar dene.'
      : 'Tarayıcı kaydı yazamadı. Önceki kayıt korundu. Depolama iznini ve boş alanı kontrol et.',
    [['Geri dön', cancel]],
  );
}
function showRecovery() {
  const raw = saves.damaged;
  const actions: Action[] = [
    ['Ham kaydı indir', () => download(raw, 'Ludus-hasarli.json')],
    ['Yedek yükle', chooseFile, 'primary'],
  ];
  if (saves.backup) {
    actions.push([
      'Yeni oyun',
      () =>
        show(
          'Yeni oyun başlatılsın mı?',
          'Ana kayıt sıfırlanacak. Okunamayan kaydın ayrı kopyası bu tarayıcıda kalacak.',
          [
            ['Vazgeç', cancel],
            ['Yeni oyun başlat', () => replace(JSON.stringify(newGame())), 'danger'],
          ],
        ),
    ]);
  } else {
    actions.push(['Kaydetmeden oyna', () => dialog.close()]);
  }
  show(
    'Kayıt açılamadı',
    saves.backup
      ? 'Oyunun kaydına dokunmadık. Bir kopyasını bu tarayıcıda sakladık. Ham kaydı indirebilir veya sağlam bir JSON yedeği yükleyebilirsin.'
      : 'Tarayıcı ayrı kopya oluşturamadı. Ana kayıt korumada. Ham kaydı indirip yer açtıktan sonra tekrar dene. Şimdi oynarsan ilerlemen kaydedilmeyecek.',
    actions,
  );
}
export function warnSave() {
  if (saves.damaged !== null) return showRecovery();
  if (!saves.issue) return;
  const why =
    saves.issue === 'changed'
      ? 'Kayıt başka bir sekmede değişti. Bu sekme diğer kaydın üzerine yazmayacak.'
      : saves.issue === 'unreadable'
        ? 'Tarayıcının kayıt alanına erişilemiyor. Bu oturumdaki ilerlemen sayfayı kapatınca kaybolacak.'
        : 'Tarayıcı son ilerlemeni kaydedemedi. Boş alanı ve depolama iznini kontrol et.';
  const actions: Action[] = [['Anladım', () => dialog.close()]];
  if (s.created) actions.push(['Dışa aktar', exportGame, 'primary']);
  show('Otomatik kayıt durdu', why + ' Ayarlar’dan ilerlemeni dosyaya aktarabilirsin.', actions);
}
dialog.oncancel = (event) => {
  if (saves.damaged !== null) {
    event.preventDefault();
    showRecovery();
  }
};
picker.onchange = async () => {
  const file = picker.files?.[0];
  if (!file) return;
  try {
    if (file.size > 1024 * 1024) throw new Error();
    const text = await file.text();
    const candidate = saves.parse(text);
    const summary = candidate.created
      ? candidate.name +
        ' · ' +
        candidate.day +
        '. gün · Seviye ' +
        candidate.level +
        ' · ' +
        candidate.gold +
        ' altın'
      : 'Yeni oyun · Karakter oluşturulmamış';
    show('Yedek yüklensin mi?', summary + '\n\nBu dosya mevcut oyun kaydının yerini alacak.', [
      ['Vazgeç', cancel],
      ['Yedeği yükle', () => replace(text), 'primary'],
    ]);
  } catch {
    show('Yedek açılamadı', 'Oyun kaydı değişmedi. Geçerli bir Ludus JSON yedeği seç. En fazla 1 MB.', [
      ['Geri dön', cancel],
      ['Başka dosya seç', chooseFile, 'primary'],
    ]);
  }
};
export function savePanelOpen() {
  return dialog.open;
}
export function transfer(action: string) {
  if (action === 'export-save') exportGame();
  else if (action === 'import-save') chooseFile();
  else return false;
  return true;
}
