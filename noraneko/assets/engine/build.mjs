// Bundles src/ into one offline file: outputs/index.html
import { build } from 'esbuild'; import fs from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', loader: { '.webp': 'binary' }, write: false });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'); fs.mkdirSync('outputs', { recursive: true });
fs.writeFileSync('outputs/index.html', fs.readFileSync('src/index.html', 'utf8').replace('/*BUNDLE*/', () => js)); console.log('outputs/index.html', (fs.statSync('outputs/index.html').size / 1024 | 0) + ' KB');
