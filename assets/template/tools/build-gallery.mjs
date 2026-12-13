/**
 * 扫描 photos/ 目录，生成 assets/gallery.js
 * 用法：node tools/build-gallery.mjs
 */
import { readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname, extname, basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const photosDir = join(root, 'photos');
const outFile = join(root, 'assets', 'gallery.js');

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.bmp']);

if (!existsSync(photosDir)) {
  mkdirSync(photosDir, { recursive: true });
  console.log('created folder: ' + photosDir);
}

const files = readdirSync(photosDir)
  .filter((name) => !name.startsWith('.'))
  .filter((name) => IMAGE_EXT.has(extname(name).toLowerCase()))
  .filter((name) => {
    try { return statSync(join(photosDir, name)).isFile(); } catch { return false; }
  });

// 自然排序：2.jpg 排在 10.jpg 前面
const collator = new Intl.Collator('zh-Hans-CN', { numeric: true, sensitivity: 'base' });
files.sort(collator.compare);

const photos = files.map((name) => {
  const raw = basename(name, extname(name));
  // 去掉开头的序号前缀（如 "01-xxx" / "03_xxx" / "05 xxx"），只用于排序
  const title = raw.replace(/^\d+\s*[-_.、\s]\s*/, '').replace(/[_-]+/g, ' ').trim() || raw;
  return { src: 'photos/' + name, title };
});

mkdirSync(dirname(outFile), { recursive: true });

const payload =
  '/* 由 tools/build-gallery.mjs 自动生成，请勿手改 */\n' +
  'window.GALLERY = ' +
  JSON.stringify({ generatedAt: new Date().toISOString(), photos }, null, 2) +
  ';\n';

writeFileSync(outFile, payload, 'utf8');

console.log('photos found: ' + photos.length);
console.log('written: ' + outFile);
if (!photos.length) {
  console.log('tip: put .jpg / .png files into ' + photosDir);
}