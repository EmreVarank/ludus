// Sayfaya oyundan önce eklenir. Oyunun kaynağını değiştirmez, yalnızca gözler.
(() => {
  const frames = [];
  const contexts = [];
  const tasks = [];
  const outside = [];
  let current;
  let inside = false; // yalnızca bir kare geri çağrısı çalışırken doğru
  const kinds = new WeakMap();
  const label = (gl) => {
    const c = gl.canvas;
    return c.className || c.parentElement?.className || 'adsiz';
  };
  const rawGet = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const gl = rawGet.call(this, type, ...rest);
    if (gl && type === 'webgl2' && !kinds.has(gl)) {
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const entry = {
        ref: new WeakRef(gl),
        gpu: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
        timer: gl.getExtension('EXT_disjoint_timer_query_webgl2'),
        pending: [],
      };
      kinds.set(gl, entry);
      contexts.push(entry);
    }
    return gl;
  };
  const proto = WebGL2RenderingContext.prototype;
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const raw = proto[name];
    proto[name] = function (...args) {
      if (inside && current) {
        const entry = kinds.get(this);
        let seen = current.gl.get(this);
        if (!seen) {
          seen = { calls: 0, query: null };
          current.gl.set(this, seen);
          // Her on karede bir ölç. Sorgular çizimi yavaşlatmasın.
          if (entry?.timer && window.__olcum.gpu && !current.gpuBusy && current.n % 10 === 0) {
            seen.query = this.createQuery();
            this.beginQuery(entry.timer.TIME_ELAPSED_EXT, seen.query);
            current.gpuBusy = true;
          }
        }
        seen.calls++;
      } else if (outside.at(-1)?.on !== label(this) || performance.now() - outside.at(-1).t > 5)
        // Oyun bazı ilk kareleri döngü dışında, doğrudan çizer.
        outside.push({ t: performance.now(), on: label(this) });
      return raw.apply(this, args);
    };
  }
  function settle() {
    for (const entry of contexts) {
      const gl = entry.ref.deref();
      if (!gl || !entry.pending.length) continue;
      const broken = gl.getParameter(entry.timer.GPU_DISJOINT_EXT);
      while (entry.pending.length) {
        const [query, row] = entry.pending[0];
        if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) break;
        if (!broken) row.gpu = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(query);
        entry.pending.shift();
      }
    }
  }
  let n = 0;
  function finishFrame() {
    if (!current) return;
    const { t, js, gl } = current;
    const row = { t, js, calls: 0, on: '', gpu: null, panel: !!document.querySelector('dialog[open]') };
    for (const [context, seen] of gl) {
      row.calls += seen.calls;
      row.on += (row.on && '+') + label(context);
      if (seen.query) kinds.get(context).pending.push([seen.query, row]);
    }
    frames.push(row);
    current = undefined;
  }
  // Aynı karede çalışan bütün geri çağrılar aynı zaman damgasını alır.
  const rawFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (job) =>
    rawFrame((t) => {
      if (current?.t !== t) {
        finishFrame();
        current = { t, js: 0, gl: new Map(), n: n++, gpuBusy: false };
      }
      const start = performance.now();
      inside = true;
      try {
        job(t);
      } finally {
        inside = false;
        if (current) {
          current.js += performance.now() - start;
          for (const [context, seen] of current.gl)
            if (seen.query && !seen.ended) {
              context.endQuery(kinds.get(context).timer.TIME_ELAPSED_EXT);
              seen.ended = true;
            }
        }
      }
    });
  // Oyun çizmediğinde de ekranın gerçek hızını izler.
  const ticks = [];
  rawFrame(function tick(t) {
    ticks.push(t);
    if (current && current.t < t) finishFrame();
    if (ticks.length % 5 === 0) settle();
    rawFrame(tick);
  });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) tasks.push([e.startTime, e.duration]);
  }).observe({ type: 'longtask', buffered: true });
  const hides = [];
  document.addEventListener('visibilitychange', () => document.hidden && hides.push(performance.now()));
  window.__olcum = {
    gpu: true,
    now: () => performance.now(),
    slice: (a, b) => ({
      frames: frames.filter((f) => f.t >= a && f.t <= b),
      ticks: ticks.filter((t) => t >= a && t <= b),
      tasks: tasks.filter(([t, d]) => t + d >= a && t <= b),
      outside: outside.filter((o) => o.t >= a && o.t <= b),
      hidden: document.hidden,
      covered: document.hidden || hides.some((t) => t >= a && t <= b),
    }),
    info: () => ({
      contexts: contexts.map((c) => {
        const gl = c.ref.deref();
        return { on: gl ? label(gl) : 'silindi', gpu: c.gpu, timer: !!c.timer, lost: gl ? gl.isContextLost() : true };
      }),
      canvases: document.querySelectorAll('canvas').length,
      size: [innerWidth, innerHeight, devicePixelRatio],
    }),
  };
})();
