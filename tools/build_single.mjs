// Builds dist/paper-ring.html: the whole game in one file (opens straight from disk, no web server).
// Idea from guizang-game-skill (single-HTML delivery); the code here is our own.
// Needs esbuild once:  npm i --no-save esbuild   then   node tools/build_single.mjs [--entry f.js] [--out f.html]
// The English bank is krillion-dataset (CC BY 4.0). Everything bundled is plain ES module source and assets under vendor/, assets/ and src/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argOf = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const entry = argOf('--entry') ? path.resolve(argOf('--entry')) : path.join(root, 'src/main.js');   // thử riêng một mô-đun
const outArg = argOf('--out');
const plugins = [];
// three và papercraft/ trỏ vào vendor (không dùng alias: alias của esbuild cũng ghi đè tiền tố three/addons/)
const vendor = { name: 'vendor-paths', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(root, 'vendor/three/three.module.js') }));
  b.onResolve({ filter: /^papercraft\// }, (a) => ({ path: path.join(root, 'vendor/papercraft', a.path.slice('papercraft/'.length)) }));
} };
const out = await esbuild.build({
  entryPoints: [entry], bundle: true, format: 'esm', minify: true, write: false, splitting: false,
  target: 'es2022', legalComments: 'inline', logLevel: 'warning', metafile: true, plugins: [vendor, ...plugins],
});
// v8: heroes, monsters and bosses are paper figures built in code; there are no external 3D assets to embed.
const js = out.outputFiles[0].text;
const esc = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
// font đóng gói trong assets/fonts: nhúng base64 để mở thẳng file HTML vẫn đúng dấu tiếng Việt
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8').replace(/url\(assets\/fonts\/([\w.-]+)\)/g, (m, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'assets/fonts', f)).toString('base64')})`);
const peer = fs.readFileSync(path.join(root, 'vendor/peerjs/peerjs.min.js'), 'utf8');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet" href="styles.css">/, () => `<style>\n${css}\n</style>`)
  .replace(/<link rel="stylesheet" href="(src\/css\/[\w-]+\.css)">/g, (m, f) => `<style>\n${fs.readFileSync(path.join(root, f), 'utf8')}\n</style>`)
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace(/<script type="module" src="src\/main.js"><\/script>/, () => `<script>/* PeerJS 1.5.5, MIT */\n${esc(peer)}</script>\n<script type="module">\n${esc(js)}\n</script>`);
const file = outArg ? path.resolve(outArg) : path.join(root, 'dist', 'paper-ring.html');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, html);
console.log(`${path.relative(root, file)}  ${(html.length / 1e6).toFixed(2)} MB`);
