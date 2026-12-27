// Build an offline edition using the same Vite output. No requests at runtime.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { Script } from 'node:vm';
const files = readdirSync('build/assets');
const data = (f) => readFileSync('build/assets/' + f);
const source = (suffix) => data(files.find((f) => f.endsWith(suffix))).toString();
const assets = new Map();
const type = { glb: 'model/gltf-binary', webp: 'image/webp', png: 'image/png', mp4: 'video/mp4', mp3: 'audio/mpeg' };
for (const f of files)
  if (type[f.split('.').pop()]) assets.set(f, [type[f.split('.').pop()], data(f).toString('base64')]);
// A font face cannot read its file from a variable, so the small font goes straight into the styles.
const css = source('.css').replace(/url\(\.\/([-\w]+\.woff2)\)/g, (_, name) => 'url(data:font/woff2;base64,' + data(name).toString('base64') + ')').replace(/url\(\.\/([-\w.]+)\)/g, (_, name) => 'var(--' + name.split('.')[0] + ')');
let setup = 'const pictures = Object.create(null);\n',
  js = source('.js');
for (const [f, [mime, bytes]] of assets) {
  const key = f.split('.')[0];
  const styled = css.includes('--' + key + ')');
  // Keep multi-megabyte data URLs out of inherited CSS properties. CSS and
  // the canvas loader share one short object URL for the document lifetime.
  if (styled) {
    setup += `pictures["${key}"]=mediaURL("${mime}","${bytes}");\n`;
    setup += `document.documentElement.style.setProperty("--${key}","url("+pictures["${key}"]+")");\n`;
  }
  const url = new RegExp(
    'new URL\\("(?:\\./)?' + f.replace('.', '\\.') + '",import\\.meta\\.url\\)\\.href',
    'g',
  );
  if (!styled && !url.test(js)) throw Error('Unsupported Vite reference ' + f);
  // A picture that the styles already hold is read from there, not stored twice.
  js = js.replace(url, () =>
    styled
      ? 'pictures["' + key + '"]'
      : 'mediaURL("' + mime + '","' + bytes + '")',
  );
}
if (js.includes('import.meta')) throw Error('Unresolved module asset');
const helper =
  'function mediaURL(type,text){const data=Uint8Array.fromBase64?Uint8Array.fromBase64(text):Uint8Array.from(atob(text),ch=>ch.charCodeAt(0));return URL.createObjectURL(new Blob([data],{type}))}';
const code = '(()=>{"use strict";' + helper + '\n' + setup + js + '\n})();';
new Script(code);
const html = readFileSync('build/index.html', 'utf8')
  .replaceAll('\r\n', '\n')
  .replace(/<script [^>]+><\/script>/, '')
  .replace(/<link rel="stylesheet".*?>/, () => '<style>' + css + '</style>')
  .replace('</body>', () => '<script>' + code.replaceAll(/<\/script/gi, '<\\/script') + '</script></body>');
mkdirSync('portable', { recursive: true });
writeFileSync('portable/Ludus.html', html);
console.log('Offline edition ready,', Buffer.byteLength(html), 'bytes');
