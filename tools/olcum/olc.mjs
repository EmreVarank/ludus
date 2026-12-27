// Kare süresi ölçümü. Kullanım:
//   node tools/olcum/olc.mjs --url http://localhost:4319/ --out sonuc.json --hz 60 --grup A
// Her çalıştırma geçici bir Chrome profili açar ve sonunda siler. Gerçek kayda dokunmaz.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { setTimeout as sleep } from 'node:timers/promises';

const { values: opt } = parseArgs({
  options: {
    url: { type: 'string' },
    out: { type: 'string' },
    grup: { type: 'string', default: 'A' }, // A sürekli, B kısa, C açılış, D birikme
    hz: { type: 'string', default: '60' },
    saniye: { type: 'string', default: '30' },
    tekrar: { type: 'string', default: '3' },
    isinma: { type: 'string', default: '10' },
    en: { type: 'string', default: '1366' },
    boy: { type: 'string', default: '768' },
    kart: { type: 'string', default: 'intel' }, // intel veya nvidia
    sahne: { type: 'string', default: '' }, // virgülle ayrılmış süzgeç
    deneme: { type: 'boolean', default: false }, // yalnız işlev denemesi, süreler geçersiz
    yalin: { type: 'boolean', default: false }, // aracın kendi yükü için: çizim kaydı kapalı
    'gpu-kapali': { type: 'boolean', default: false },
  },
});
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const probe = opt.yalin
  ? `(()=>{const ticks=[];requestAnimationFrame(function f(t){ticks.push(t);requestAnimationFrame(f)});
     window.__olcum={now:()=>performance.now(),info:()=>({contexts:[],canvases:0}),
     slice:(a,b)=>({frames:[],tasks:[],ticks:ticks.filter(t=>t>=a&&t<=b),hidden:document.hidden,covered:document.hidden})}})()`
  : readFileSync(new URL('./kayit.js', import.meta.url), 'utf8');
const only = opt.sahne ? opt.sahne.split(',') : null;
const wanted = (id) => !only || only.includes(id);
const reps = (n) => Math.max(1, Math.min(n, Number(opt.tekrar) === 3 ? n : Number(opt.tekrar)));

const base = {
  created: true,
  features: undefined,
  origin: 0,
  look: 0,
  jobs: [0, 0, 0, 0],
  shift: null,
  name: 'Olcum',
  day: 3,
  hp: 100,
  energy: 6,
  gold: 500,
  fame: 198,
  rank: 0,
  loss: 0,
  level: 1,
  xp: 0,
  points: 0,
  edition: 3,
  late: false,
  love: 0,
  stat: [0, 0, 0, 0, 0, 0, 0, 1],
  hair: 0,
  owned: [[0], [0], [0], [0], [0], [0]],
  gear: [0, 0, 0, 0, 0, 0],
  bonds: [0, 0, 0],
  chats: [0, 0, 0],
  favor: [0, 0, 0],
  salve: 1,
  meal: false,
  style: false,
  log: ['Olcum kaydi'],
  fight: null,
  result: null,
  calm: false,
};
const day = base;
const night = { ...base, late: true };
const duel = {
  ...base,
  fight: { hp: 300, turn: 1, cast: false, focus: 5, words: 'Sıra sende. Hamleni seç.', used: false },
};

// Yirmi dövüşe yetecek güç, can ve enerji.
const champion = { ...base, hp: 700, energy: 60, stat: [60, 40, 0, 0, 0, 0, 60, 1] };

async function openChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'ludus-olcum-'));
  const child = spawn(
    chromePath,
    [
      '--user-data-dir=' + profile,
      '--remote-debugging-port=0',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--mute-audio',
      '--window-position=20,10',
      `--window-size=${Number(opt.en) + 16},${Number(opt.boy) + 95}`,
      opt.kart === 'intel' ? '--force_low_power_gpu' : '--force_high_performance_gpu',
      ...(opt.deneme ? ['--disable-features=CalculateNativeWinOcclusion'] : []),
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const endpoint = await new Promise((done, fail) => {
    let text = '';
    const timer = setTimeout(() => fail(new Error('Chrome 20 saniyede açılmadı')), 20000);
    child.stderr.on('data', (d) => {
      text += d;
      const m = text.match(/DevTools listening on (ws:\S+)/);
      if (m) {
        clearTimeout(timer);
        done(m[1]);
      }
    });
    child.on('error', fail);
  });
  // Yeni pencere başka bir pencerenin arkasında açılırsa Chrome çizimi durdurur.
  const top = spawnSync('powershell.exe', [
    '-NoProfile', '-ExecutionPolicy', 'Bypass',
    '-File', fileURLToPath(new URL('./ustte.ps1', import.meta.url)), '-Islem', String(child.pid),
  ]);
  if (top.status) {
    child.kill();
    throw new Error('Ölçüm penceresi üste alınamadı: ' + top.stderr);
  }
  const socket = new WebSocket(endpoint);
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = fail;
  });
  let id = 0;
  const waiting = new Map();
  const errors = [];
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const [done, fail] = waiting.get(m.id);
      waiting.delete(m.id);
      m.error ? fail(new Error(m.error.message)) : done(m.result);
    } else if (m.method === 'Runtime.exceptionThrown')
      errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type))
      errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  };
  let sessionId;
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      waiting.set(++id, [done, fail]);
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const { targetInfos } = await send('Target.getTargets');
  const { targetId } = targetInfos.find((t) => t.type === 'page');
  sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Performance.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: probe });
  const busy = async () =>
    (await send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
  const run = async (code) => {
    const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? code);
    return r.result.value;
  };
  const until = async (code, ms = 15000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await run(`!!(${code})`).catch(() => false)) return;
      if (!opt.deneme && (await run('document.hidden').catch(() => false)))
        throw new Error('Ölçüm penceresi örtüldü. Bu ölçüm geçersiz.');
      await sleep(20);
    }
    const state = await run(`JSON.stringify({gizli:document.hidden,dunya:document.querySelector('#world,main')?.className,
      acik:!!document.querySelector('dialog[open]'),kare:__olcum.slice(__olcum.now()-1000,1e12).ticks.length})`).catch(String);
    throw new Error('Beklenen durum oluşmadı: ' + code + ' ' + state);
  };
  let saveScript;
  const load = async (save, ready = `document.querySelector('#life,#battlefx')`) => {
    if (saveScript) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: saveScript });
    saveScript = (
      await send('Page.addScriptToEvaluateOnNewDocument', {
        source: save
          ? `localStorage.setItem('ludus-1',${JSON.stringify(JSON.stringify(save))})`
          : `localStorage.removeItem('ludus-1')`,
      })
    ).identifier;
    await send('Page.navigate', { url: opt.url });
    await until(`window.__olcum && location.href.startsWith('http') && ${ready}`);
    if (opt['gpu-kapali']) await run('window.__olcum.gpu=false');
    await sleep(700);
  };
  const fit = async () => {
    const [w, h] = await run('[innerWidth,innerHeight]');
    if (w === Number(opt.en) && h === Number(opt.boy)) return;
    const { windowId, bounds } = await send('Browser.getWindowForTarget', { targetId });
    await send('Browser.setWindowBounds', {
      windowId,
      bounds: { width: bounds.width + Number(opt.en) - w, height: bounds.height + Number(opt.boy) - h },
    });
    await sleep(400);
  };
  const close = async () => {
    const gone = new Promise((done) => child.once('exit', done));
    await send('Browser.close').catch(() => {});
    await Promise.race([gone, sleep(5000)]);
    if (child.exitCode === null) child.kill();
    socket.close();
    await sleep(300);
    // Yalnızca bu çalıştırmanın oluşturduğu geçici profil.
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  };
  const click = (act) =>
    run(`(()=>{const b=[...document.querySelectorAll('[data-do="${act}"]')].find(b=>!b.disabled);
      if(!b)throw Error('Düğme yok: ${act}');const t=__olcum.now();b.click();return t})()`);
  const now = () => run('__olcum.now()');
  const slice = async (a, b) => {
    const data = await run(`__olcum.slice(${a},${b})`);
    // Kısa süreli örtülme de ölçümü bozar, yalnız son duruma bakmak yetmez.
    if (data.covered && !opt.deneme) throw new Error('Ölçüm penceresi örtüldü. Bu ölçüm geçersiz.');
    return data;
  };
  return { busy, send, run, until, load, fit, close, click, now, slice, errors };
}

const rank = (list, q) => {
  if (!list.length) return null;
  const a = [...list].sort((x, y) => x - y);
  return +a[Math.min(a.length - 1, Math.ceil(q * a.length) - 1)].toFixed(2);
};
const spread = (list) => ({ ortanca: rank(list, 0.5), p95: rank(list, 0.95), enUzun: rank(list, 1), sayi: list.length });
const gaps = (times) => times.slice(1).map((t, i) => t - times[i]);
/** `on` ile adı verilen yüzeye çizilen kareler sayılır. Diğer kareler atlanmış sayılır. */
function summary({ frames, ticks, tasks, hidden }, on) {
  const drawn = frames.filter((f) => f.on.split('+').some((x) => x.includes(on)));
  return {
    aralik: spread(gaps(drawn.map((f) => f.t))),
    js: spread(drawn.map((f) => f.js)),
    gpu: spread(drawn.filter((f) => f.gpu !== null).map((f) => f.gpu)),
    cagri: rank(drawn.map((f) => f.calls), 0.5),
    ekranHz: +(1000 / rank(gaps(ticks), 0.5)).toFixed(1),
    uzunIs: tasks.map(([, d]) => Math.round(d)),
    gizli: hidden,
  };
}
/** Parçaların aralıkları birbirine karışmasın diye ayrı hesaplanıp birleştirilir. */
function merge(parts, on) {
  const rows = parts.map((p) => p.frames.filter((f) => f.on.split('+').some((x) => x.includes(on))));
  const all = rows.flat();
  return {
    aralik: spread(rows.flatMap((r) => gaps(r.map((f) => f.t)))),
    js: spread(all.map((f) => f.js)),
    gpu: spread(all.filter((f) => f.gpu !== null).map((f) => f.gpu)),
    cagri: rank(all.map((f) => f.calls), 0.5),
    uzunIs: parts.flatMap((p) => p.tasks.map(([, d]) => Math.round(d))),
    parca: parts.length,
  };
}

const result = { tarih: new Date().toISOString(), secenek: opt, sahneler: {}, hatalar: [], kartlar: {} };
const save = () => writeFileSync(opt.out, JSON.stringify(result, null, 1));
const shut = 'dialog[open]';
async function note(b, id) {
  const info = await b.run('__olcum.info()');
  result.kartlar[id] = info;
  // Açılıştaki WebGL yoklaması hemen bırakılır, oyunun çizdiği yüzeylere bakılır.
  for (const c of info.contexts.filter((c) => !c.lost))
    if (!new RegExp(opt.kart, 'i').test(c.gpu)) result.hatalar.push(`${id}: beklenmeyen ekran kartı ${c.gpu}`);
}
/** Ekran hızı boş sayfada ölçülür. Ağır bir sahne tarayıcının kare hızını düşürebilir. */
async function guard(b) {
  await b.send('Page.bringToFront');
  await b.send('Page.navigate', { url: 'data:text/html,<title>Ludus olcum</title>' });
  await sleep(1500);
  const { ticks, hidden } = await b.slice((await b.now()) - 1000, 1e12);
  if (hidden || ticks.length < 10) throw new Error(`Ölçüm penceresi görünmüyor (gizli: ${hidden}, kare: ${ticks.length})`);
  const hz = 1000 / rank(gaps(ticks), 0.5);
  if (!opt.deneme && Math.abs(hz - Number(opt.hz)) > Number(opt.hz) * 0.07)
    throw new Error(`Ekran ${hz.toFixed(0)} Hz, beklenen ${opt.hz} Hz`);
  result.ekranHz = +hz.toFixed(1);
}

async function goShop(b, place) {
  await b.click('visit:' + place);
  await b.until(`document.querySelector('${shut} .shop-stage canvas')`);
}
async function closePanel(b) {
  await b.run(`document.querySelector('${shut} [data-do="city"]').click()`);
  await b.until(`!document.querySelector('${shut}')`);
}
async function goTavern(b) {
  await b.click('visit:5');
  await b.until(`document.querySelector('section.room canvas') && !document.querySelector('.opening')`);
}

async function groupA(b) {
  const steady = {
    A1: [day, 'residents', async () => {}],
    A2: [night, 'residents', async () => {}],
    A3: [day, 'room', () => goTavern(b)],
    A4: [night, 'room', () => goTavern(b)],
    A5: [duel, 'combatants', async () => {}],
    A6: [day, 'shop-stage', () => goShop(b, 4)],
    A7: [day, 'shop-stage', () => goShop(b, 1)],
  };
  for (const [id, [state, on, enter]] of Object.entries(steady)) {
    if (!wanted(id)) continue;
    await b.load(state);
    await b.fit();
    await enter();
    await sleep(Number(opt.isinma) * 1000);
    result.sahneler[id] = [];
    for (let i = 0; i < Number(opt.tekrar); i++) {
      const before = await b.busy();
      const from = await b.now();
      await sleep(Number(opt.saniye) * 1000);
      const to = await b.now();
      const load = (await b.busy()) - before;
      result.sahneler[id].push({
        ...summary(await b.slice(from, to), on),
        // Ana iş parçacığının dolu olduğu süre, yüzde.
        anaIsYuzde: +((load * 1e5) / (to - from)).toFixed(1),
      });
    }
    await note(b, id);
    save();
    console.log(id, JSON.stringify(result.sahneler[id].map((r) => [r.aralik, r.js.p95, r.gpu.p95, r.ekranHz, r.anaIsYuzde])));
  }
}

async function groupB(b) {
  const record = (id, on, parts) => {
    result.sahneler[id] = merge(parts, on);
    save();
    console.log(id, JSON.stringify(result.sahneler[id]));
  };
  if (wanted('B1')) {
    await b.load(night);
    await b.fit();
    const parts = [];
    // Hamam ile berber haritanın iki ucunda.
    await goShop(b, 1);
    await closePanel(b);
    for (let i = 0; i < reps(10); i++) {
      await sleep(300);
      const from = await b.click('visit:' + (i % 2 ? 1 : 6));
      await b.until(`document.querySelector('${shut}')`);
      const part = await b.slice(from, await b.now());
      part.frames = part.frames.filter((f) => !f.panel);
      parts.push(part);
      await closePanel(b);
    }
    await note(b, 'B1');
    record('B1', 'residents', parts);
  }
  if (wanted('B2')) {
    await b.load(night);
    await b.fit();
    await goTavern(b);
    await sleep(3500);
    // Ekranda en soldaki ve en sağdaki müşteri arasında gidip gelir.
    const ends = await b.run(`(()=>{const p=[...document.querySelectorAll('.person:not(.keeper)')];
      return [p[0].dataset.do,p.at(-1).dataset.do]})()`);
    const parts = [];
    for (let i = 0; i <= reps(10); i++) {
      const from = await b.click(ends[i % 2]);
      await b.until(`document.querySelector('${shut}')`);
      const part = await b.slice(from, await b.now());
      part.frames = part.frames.filter((f) => !f.panel);
      // İlk yürüyüş yalnızca başlangıç yerine götürür.
      if (i) parts.push(part);
      await closePanel(b);
      await sleep(300);
    }
    await note(b, 'B2');
    record('B2', 'room', parts);
  }
  if (wanted('B3')) {
    const names = { 2: 'savusturma', 1: 'agir', 0: 'hizli', 4: 'ayIsigi' };
    const parts = { 2: [], 1: [], 0: [], 4: [] };
    for (let i = 0; i < reps(10); i++) {
      await b.load(duel);
      await b.fit();
      for (const m of [2, 1, 0, 4]) {
        if (!(await b.run(`!!document.querySelector('[data-do="move:${m}"]:not(:disabled)')`))) continue;
        const from = await b.click('move:' + m);
        await b.until(`!document.querySelector('.busy') && (document.querySelector('.actions') || document.querySelector('.outcome'))`);
        parts[m].push(await b.slice(from, await b.now()));
        await sleep(250);
      }
    }
    await note(b, 'B3');
    for (const m of [2, 1, 0, 4]) record('B3-' + names[m], 'combatants', parts[m]);
  }
  if (wanted('B4')) {
    await b.load(day);
    await b.fit();
    for (const [place, name] of [[4, 'Rufus'], [3, 'Bruno'], [6, 'Milo'], [1, 'Flora'], [2, 'Titus']]) {
      const parts = [];
      await goShop(b, place);
      for (let i = 0; i < reps(5); i++) {
        await closePanel(b);
        await sleep(300);
        // Oyuncu kapıda durduğu için dükkân yürümeden açılır.
        const from = await b.click('visit:' + place);
        await sleep(3050);
        parts.push(await b.slice(from, from + 3000));
      }
      await closePanel(b);
      record('B4-' + name, 'shop-stage', parts);
    }
    await note(b, 'B4');
  }
}

async function groupC() {
  // Tıklamadan, hedef yüzeye yapılan ilk çizimin bittiği kareye kadar.
  const enter = {
    sehir: [null, 'residents', 'create'],
    arenaKarti: [day, null, 'visit:0'],
    dovus: [day, 'combatants', 'begin'],
    taverna: [day, 'room', 'visit:5'],
    rufus: [day, 'shop-stage', 'visit:4'],
  };
  for (const [id, [state, on, act]] of Object.entries(enter)) {
    if (!wanted(id)) continue;
    const rows = { soguk: [], sicak: [] };
    for (let i = 0; i < reps(5); i++) {
      const b = await openChrome();
      try {
        if (!i) await guard(b);
        await b.load(state, state ? undefined : `document.querySelector('[data-do="create"]')`);
        await b.fit();
        for (const kind of ['soguk', 'sicak']) {
          if (kind === 'sicak') {
            // Aynı tarayıcıda sayfa yenilenir. Shader önbelleği dolu, modeller yeniden kurulur.
            await b.load(state, state ? undefined : `document.querySelector('[data-do="create"]')`);
          }
          if (id === 'dovus') {
            await b.click('visit:0');
            await b.until(`document.querySelector('${shut} [data-do="begin"]')`);
            await sleep(2500);
          }
          const from = await b.click(act);
          const done = {
            sehir: `document.querySelector('#life')`,
            arenaKarti: `document.querySelector('${shut} .duelintro canvas')`,
            dovus: `document.querySelector('#battlefx')`,
            taverna: `document.querySelector('section.room canvas') && !document.querySelector('.opening')`,
            rufus: `document.querySelector('${shut} .shop-stage canvas')`,
          }[id];
          await b.until(done);
          await sleep(1500);
          const data = await b.slice(from, from + 6000);
          // Yürüme süresi açılış donması değildir, varıştan sonrası sayılır.
          const first = on && data.frames.find((f) => f.on.split('+').some((x) => x.includes(on)));
          const held = Math.max(0, ...gaps(data.ticks));
          const direct = on && data.outside.find((o) => o.on.includes(on));
          const seen = [first && first.t + first.js, direct && direct.t].filter(Boolean);
          rows[kind].push({
            ilkKare: seen.length ? +(Math.min(...seen) - from).toFixed(0) : null,
            enUzunDonma: +Math.max(held, ...data.tasks.map(([, d]) => d)).toFixed(0),
            uzunIs: data.tasks.map(([, d]) => Math.round(d)),
          });
        }
        if (!i) await note(b, 'C-' + id);
        result.hatalar.push(...b.errors.map((e) => `C-${id}: ${e}`));
      } finally {
        await b.close();
      }
    }
    result.sahneler['C-' + id] = rows;
    save();
    console.log('C-' + id, JSON.stringify(rows));
  }
}

async function groupD(b) {
  await b.load(champion);
  await b.fit();
  await b.send('HeapProfiler.enable');
  const rows = [];
  const rounds = Number(opt.tekrar) === 3 ? 20 : Number(opt.tekrar);
  for (let i = 1; i <= rounds; i++) {
    await goShop(b, 4);
    await sleep(300);
    await closePanel(b);
    await goTavern(b);
    await sleep(500);
    await b.run(`document.querySelector('[data-do="leave"]').click()`);
    await b.until(`document.querySelector('#life')`);
    await b.click('visit:0');
    await b.until(`document.querySelector('${shut} [data-do="begin"]')`);
    await b.click('begin');
    await b.until(`document.querySelector('#battlefx')`);
    for (let turn = 0; turn < 12 && !(await b.run(`!!document.querySelector('.outcome')`)); turn++) {
      await sleep(200);
      await b.click('move:0');
      await b.until(`document.querySelector('.outcome') || !document.querySelector('.busy')`);
    }
    await b.click('finish:0');
    await b.until(`document.querySelector('#life')`);
    if (i === 1 || i === rounds / 2 || i === rounds) {
      await b.send('HeapProfiler.collectGarbage');
      const { usedSize } = await b.send('Runtime.getHeapUsage');
      const { nodes, jsEventListeners } = await b.send('Memory.getDOMCounters');
      const { contexts, canvases } = await b.run('__olcum.info()');
      rows.push({
        tur: i,
        bellekMB: +(usedSize / 1048576).toFixed(1),
        dugum: nodes,
        dinleyici: jsEventListeners,
        baglam: contexts.filter((c) => !c.lost).length,
        tuval: canvases,
      });
      result.sahneler.D = rows;
      save();
      console.log('D', JSON.stringify(rows.at(-1)));
    }
  }
}

if (!opt.url || !opt.out) throw new Error('--url ve --out gerekli');
if (opt.grup === 'C') await groupC();
else {
  const b = await openChrome();
  try {
    await guard(b);
    await { A: groupA, B: groupB, D: groupD }[opt.grup](b);
  } finally {
    result.hatalar.push(...b.errors);
    save();
    await b.close();
  }
}
result.hatalar = [...new Set(result.hatalar)];
save();
console.log('hatalar', JSON.stringify(result.hatalar));
