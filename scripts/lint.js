// 의존성 없는 간단한 린트: JS 문법 + 몇 가지 규칙 + HTML 기본 검사
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const errors = [];
const report = (file, line, msg) => errors.push(`${file}:${line}  ${msg}`);

// 검사할 JS 조각들: [표시용 파일명, 코드, 시작 줄 번호]
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sources = [['roulette.js', fs.readFileSync(path.join(root, 'roulette.js'), 'utf8'), 1]];
const scriptRe = /<script>([\s\S]*?)<\/script>/g;
let m;
while ((m = scriptRe.exec(html))) {
  const startLine = html.slice(0, m.index).split('\n').length;
  sources.push(['index.html', m[1], startLine]);
}

const RULES = [
  [/\bdebugger\b/, 'debugger 문이 남아 있습니다'],
  [/\bconsole\.log\(/, 'console.log가 남아 있습니다'],
  [/^\s*var\s/, 'var 대신 const/let을 사용하세요'],
  [/\beval\(/, 'eval은 사용하지 마세요'],
  [/innerHTML\s*=\s*`[^`]*\$\{/, 'innerHTML에 값을 끼워 넣지 마세요 (XSS 위험) — textContent를 사용하세요'],
  [/\s+$/, '줄 끝 공백'],
];

for (const [file, code, start] of sources) {
  try {
    new vm.Script(code, { filename: file });
  } catch (e) {
    report(file, start, `문법 오류: ${e.message}`);
    continue;
  }
  code.split('\n').forEach((line, i) => {
    for (const [re, msg] of RULES) if (re.test(line)) report(file, start + i, msg);
  });
}

// HTML 기본 검사
if (!/<html[^>]*\blang=/.test(html)) report('index.html', 1, '<html>에 lang 속성이 없습니다');
if (!/<meta[^>]*name="viewport"/.test(html)) report('index.html', 1, 'viewport meta 태그가 없습니다');

// getElementById('x')로 찾는 id가 HTML에 실제로 있는지
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]));
for (const x of html.matchAll(/getElementById\('([^']+)'\)/g)) {
  if (!ids.has(x[1])) report('index.html', html.slice(0, x.index).split('\n').length, `id="${x[1]}" 요소가 없습니다`);
}

// target="_blank" 링크에는 rel="noopener"
for (const x of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) {
  if (!/rel="[^"]*noopener/.test(x[0])) report('index.html', html.slice(0, x.index).split('\n').length, 'target="_blank" 링크에 rel="noopener"가 없습니다');
}

if (errors.length) {
  console.error(`lint: 문제 ${errors.length}개\n` + errors.map(e => '  ' + e).join('\n'));
  process.exit(1);
}
console.log(`lint: OK (${sources.length}개 스크립트 검사)`);
