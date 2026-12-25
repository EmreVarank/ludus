import { theater } from './shops/stage.js';
import rufus from './art/rufus.png';
import { bounds, readClip, writeClip, type Clip } from './clips';

const direction: Record<string, string> = {
  armor:
    'The smith looks at the glowing plate and swings the hammer down once in a natural heavy arc. At impact only, a few sparks scatter. The tongs stay firmly on the plate. The hammer rebounds slightly. He then lifts his gaze to the customer and gives one short nod.',
  tavern:
    'A Roman innkeeper slides one clay cup across the counter, lets go and looks up with a welcoming smile. Two patrons talk quietly behind her.',
  barber:
    'An elderly Roman barber makes two precise snips with one pair of small shears, lowers his hand and gestures to the empty chair.',
  bath: 'A Roman bath attendant sets down a bowl of water with rose petals. Ripples settle. Soft steam drifts past the columns.',
  train:
    'A veteran Roman gladiator raises his wooden shield to block a practice strike. He braces, lowers his shield and nods.',
  weapon:
    'A Roman swordsmith turns the short blade in his hand to check the edge in the forge light, then offers the hilt toward the viewer.',
};
const prompt = (id: string) =>
  'Single continuous shot, 16:9. Hand-inked Roman graphic novel, deep blue shadows, warm ember light, grounded human anatomy. ' +
  direction[id] +
  ' Complete the action in the first three seconds. Then hold the pose. Fixed camera. Preserve face, tools, hands, framing and brushwork. No cuts, speech, music, text or extra objects. Silent.';
export function cinemaMarkup(id: string, name: string) {
  const forge = id === 'armor';
  return `<div class="director">
 <div class="cinema">
 <div class="shop-stage ${id}" role="img" aria-label="${name} · dükkân sahnesi"></div>
 <video muted playsinline preload="auto" hidden aria-label="${name} · giriş sahnesi"></video>
 <button class="replay" hidden type="button" aria-label="Tekrar oynat" title="Tekrar oynat"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8 8 0 1 1 1.4 7M4 4v6h6"/></svg></button>
 </div>
 <details class="film-edit">
 <summary><span class="film-status">${forge ? 'Ocak başında' : 'Dükkân sahnesi'}</span><span>Sahneyi düzenle</span></summary>
 <div class="cut">
 <div class="files"><button type="button" class="pick">Video seç</button><input type="file" accept="video/mp4,video/webm,.mp4,.webm" hidden>
 ${forge ? `<a href="${rufus}" download="Rufus.png">Görseli indir</a>` : ''}<button type="button" class="copy">Komutu kopyala</button></div>
 <small>MP4 veya WebM · En fazla 60 MB. Video sessiz oynar ve bu tarayıcıda saklanır.</small>
 <div class="trim" hidden><label>Başlangıç <output></output><input aria-label="Sahnenin başlangıcı" type="range" min="0" step="0.05" value="0"></label>
 <div class="files"><button type="button" class="preview-cut">Önizle</button><button type="button" class="apply-cut">Kaydet</button><button type="button" class="cancel-cut">Vazgeç</button></div></div>
 <button type="button" class="restore" hidden>İlk sahneye dön</button>
 <div role="status" class="feedback"></div>
 </div></details></div>`;
}

export function presentScene(
  id: string,
  panel: HTMLDialogElement,
  old: HTMLElement | null,
  resume: boolean,
  calm: boolean,
  notify: (s: string) => void,
) {
  const root = panel.querySelector<HTMLElement>('.director')!;
  if (old) {
    root.replaceWith(old);
    if (resume)
      old
        .querySelector('video')
        ?.play()
        .catch(() => {});
    return;
  }
  const get = <T extends HTMLElement = HTMLButtonElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const v = get<HTMLVideoElement>('video'),
    pick = get<HTMLInputElement>('input[type=file]'),
    slider = get<HTMLInputElement>('input[type=range]');
  const edit = get<HTMLDetailsElement>('details'),
    feedback = get<HTMLElement>('.feedback');
  const quiet = calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('quiet', quiet);
  v.muted = true;
  let current: Clip | undefined,
    draft: Clip | undefined,
    objectURL = '',
    generation = 0,
    limit = 0,
    first = 0,
    anim = 0,
    disposed = false;
  let live: ReturnType<typeof theater>;
  const release = () => {
    live?.stop();
    live = undefined;
    cancelAnimationFrame(anim);
    v.pause();
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = '';
  };
  const watcher = new MutationObserver(() => {
    if (!root.isConnected || !panel.open) {
      disposed = true;
      watcher.disconnect();
      release();
    }
  });
  watcher.observe(panel, { childList: true, attributes: true, attributeFilter: ['open'] });
  const play = () => {
    cancelAnimationFrame(anim);
    if (v.hidden) {
      live?.replay();
      return;
    }
    if (!v.duration) return;
    v.currentTime = first;
    const stop = () => {
      if (v.paused || disposed) return;
      if (v.currentTime >= limit - 0.015) {
        v.pause();
        v.currentTime = Math.max(first, limit - 0.033);
        return;
      }
      anim = requestAnimationFrame(stop);
    };
    v.play()
      .then(stop)
      .catch(() => {});
  };
  function setRange(time: number) {
    const { from, to } = bounds(v.duration, time);
    first = from;
    limit = to;
    get<HTMLOutputElement>('output').value = from.toFixed(2) + ' – ' + to.toFixed(2) + ' sn';
    if (draft) draft.start = from;
  }
  function restore() {
    draft = undefined;
    get('.trim').hidden = true;
    get('.restore').hidden = !current;
    load(current);
  }
  function load(clip?: Clip) {
    generation++;
    release();
    const src = clip ? (objectURL = URL.createObjectURL(clip.file)) : undefined;
    v.hidden = true;
    get('.replay').hidden = true;
    get<HTMLElement>('.film-status').textContent = draft
      ? 'Önizleme'
      : current
        ? 'Özel sahne'
        : id === 'armor'
          ? 'Ocak başında'
          : 'Dükkân sahnesi';
    v.onloadedmetadata = null;
    v.onerror = null;
    if (!src) {
      v.removeAttribute('src');
      v.load();
      live = theater(id, get<HTMLElement>('.shop-stage'), quiet);
      get('.replay').hidden = !live || quiet;
      return;
    }
    const stamp = generation;
    const fail = () => {
      if (stamp !== generation || disposed) return;
      if (draft) restore();
      else if (current) {
        current = undefined;
        restore();
        get('.restore').hidden = false;
      } else v.hidden = true;
      feedback.textContent = 'Bu video oynatılamadı. H.264 MP4 veya WebM dene.';
      edit.open = true;
    };
    v.onerror = fail;
    v.onloadedmetadata = () => {
      if (stamp !== generation || disposed) return;
      if (!Number.isFinite(v.duration) || v.duration < 0.3 || !v.videoWidth) return fail();
      setRange(clip?.start ?? 0);
      v.hidden = false;
      get('.replay').hidden = false;
      if (draft) {
        get('.trim').hidden = false;
        get('.restore').hidden = true;
        slider.max = String(Math.max(0, v.duration - 3));
        slider.disabled = v.duration <= 3;
        slider.value = String(first);
      }
      if (!quiet || draft) play();
      else v.currentTime = first;
    };
    v.src = src;
  }
  get('.replay').onclick = play;
  get('.preview-cut').onclick = play;
  get('.pick').onclick = () => pick.click();
  pick.onchange = () => {
    const file = pick.files?.[0];
    pick.value = '';
    if (!file) return;
    if (!/\.(mp4|webm)$/i.test(file.name) || file.size > 60 * 1024 * 1024 || !file.size) {
      feedback.textContent = '60 MB altında bir MP4 veya WebM seç.';
      return;
    }
    feedback.textContent = '';
    get('.trim').hidden = true;
    draft = { file, start: 0 };
    load(draft);
  };
  slider.oninput = () => {
    v.pause();
    setRange(Number(slider.value));
    v.currentTime = first;
  };
  get('.cancel-cut').onclick = () => {
    feedback.textContent = '';
    restore();
  };
  edit.ontoggle = () => {
    if (!edit.open && draft) restore();
  };
  const commit = async (clip: Clip | null) => {
    const persistent = await writeClip(id, clip);
    if (disposed) return;
    current = clip ?? undefined;
    restore();
    edit.open = false;
    feedback.textContent = '';
    notify(
      persistent
        ? clip
          ? 'Sahne kaydedildi.'
          : 'İlk sahneye dönüldü.'
        : 'Tarayıcı kaydı kapalı. Değişiklik bu oturumda geçerli.',
    );
  };
  get('.apply-cut').onclick = () => {
    if (draft) void commit(draft);
  };
  get('.restore').onclick = () => void commit(null);
  get('.copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(prompt(id));
      feedback.textContent = 'Video komutu kopyalandı.';
    } catch {
      const area = document.createElement('textarea');
      area.value = prompt(id);
      area.readOnly = true;
      feedback.replaceChildren(area);
      area.select();
    }
  };
  const initial = generation;
  void readClip(id).then((saved) => {
    if (generation === initial && !disposed) {
      current = saved;
      restore();
    }
  });
}
