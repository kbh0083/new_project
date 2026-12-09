// 배포용 파일을 dist/ 폴더로 복사하고, 참조하는 파일이 모두 있는지 확인한다
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const FILES = ['index.html', 'roulette.js'];

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const refs = [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
const missing = refs.filter(r => !FILES.includes(r) || !fs.existsSync(path.join(root, r)));
if (missing.length) {
  console.error(`build: index.html이 참조하는 파일이 없거나 빌드 목록에 없습니다: ${missing.join(', ')}`);
  process.exit(1);
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
for (const f of FILES) fs.copyFileSync(path.join(root, f), path.join(dist, f));
console.log(`build: OK (dist/에 ${FILES.length}개 파일)`);
