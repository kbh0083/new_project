'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../roulette.js');

// 재현 가능한 난수 (테스트용)
function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

test('메뉴 이름은 전체에서 중복되지 않는다', () => {
  const names = Object.values(R.MENUS).flat().map(([n]) => n);
  assert.equal(new Set(names).size, names.length);
});

test('shuffle은 원본을 바꾸지 않고 같은 원소를 돌려준다', () => {
  const a = [1, 2, 3, 4, 5];
  const b = R.shuffle(a, seeded(1));
  assert.deepEqual(a, [1, 2, 3, 4, 5]);
  assert.deepEqual([...b].sort(), [1, 2, 3, 4, 5]);
});

test('buildPool: 선택한 카테고리만, 제외한 메뉴는 빼고', () => {
  const { pool } = R.buildPool({ selected: new Set(['양식']), excluded: new Set(['피자']) });
  assert.deepEqual(pool.map(i => i.name), ['파스타', '스테이크', '리조또', '샐러드']);
});

test('buildPool: 카테고리를 안 고르면 후보 0개', () => {
  assert.equal(R.buildPool({ selected: new Set() }).pool.length, 0);
});

test('buildPool: 최근 메뉴를 빼고 개수를 알려준다', () => {
  const r = R.buildPool({ selected: new Set(['양식']), recent: new Set(['피자', '초밥']), skipRecent: true });
  assert.equal(r.pool.length, 4);
  assert.equal(r.recentCount, 1);
});

test('buildPool: 최근 제외로 후보가 0개면 제외를 무시한다', () => {
  const menus = { 'A': [['x', '🍎'], ['y', '🍐']] };
  const r = R.buildPool({ menus, selected: new Set(['A']), recent: new Set(['x', 'y']), skipRecent: true });
  assert.equal(r.pool.length, 2);
  assert.equal(r.recentCount, 0);
});

test('buildPool: skipRecent가 꺼져 있으면 최근 메뉴도 후보', () => {
  const r = R.buildPool({ selected: new Set(['양식']), recent: new Set(['피자']), skipRecent: false });
  assert.equal(r.pool.length, 5);
});

test('pickWheel: 최대 MAX_SLOTS개, 중복 없음', () => {
  const all = R.buildPool({ selected: new Set(Object.keys(R.MENUS)) }).pool;
  const wheel = R.pickWheel(all, R.MAX_SLOTS, seeded(7));
  assert.equal(wheel.length, R.MAX_SLOTS);
  assert.equal(new Set(wheel.map(i => i.name)).size, R.MAX_SLOTS);
});

test('pickWheel: 후보가 적으면 전부 올린다', () => {
  const pool = R.buildPool({ selected: new Set(['패스트푸드']) }).pool;
  assert.equal(R.pickWheel(pool).length, pool.length);
});

test('topUpWheel: 빈자리를 돌림판에 없던 메뉴로 채운다', () => {
  const pool = R.buildPool({ selected: new Set(['한식', '중식']) }).pool;
  const wheel = R.pickWheel(pool, R.MAX_SLOTS, seeded(3)).slice(1);
  const out = R.topUpWheel(wheel, pool, R.MAX_SLOTS, seeded(4));
  assert.equal(out.length, R.MAX_SLOTS);
  assert.equal(new Set(out.map(i => i.name)).size, R.MAX_SLOTS);
  assert.deepEqual(out.slice(0, wheel.length), wheel);
});

test('topUpWheel: 채울 메뉴가 없으면 그대로', () => {
  const pool = [{ name: 'a', emoji: '' }];
  assert.deepEqual(R.topUpWheel(pool, pool, 10), pool);
});

test('spinEnd: 멈춘 위치의 칸이 항상 target과 같다', () => {
  const rand = seeded(42);
  for (let k = 0; k < 5000; k++) {
    const n = 1 + Math.floor(rand() * R.MAX_SLOTS);
    const target = Math.floor(rand() * n);
    const rotation = (rand() - 0.5) * 100;
    const end = R.spinEnd(rotation, n, target, 0.15 + rand() * 0.7);
    assert.equal(R.pointerIndex(end, n), target, `n=${n} target=${target} rotation=${rotation}`);
    assert.ok(end > rotation, '항상 앞으로 돈다');
  }
});

test('pointerIndex: 회전 0이면 0번 칸, 칸 하나만큼 거꾸로 돌면 1번 칸', () => {
  assert.equal(R.pointerIndex(0, 4), 0);
  assert.equal(R.pointerIndex(-R.TAU / 4 - 0.01, 4), 1);
});

test('mapLinks: 메뉴 이름을 인코딩한 지도 링크', () => {
  const l = R.mapLinks('짜장면');
  assert.equal(l.naver, 'https://map.naver.com/p/search/' + encodeURIComponent('짜장면 맛집'));
  assert.ok(l.kakao.startsWith('https://map.kakao.com/?q='));
  assert.ok(!R.mapLinks('a&b<c>').kakao.includes('<'));
});

test('formatTime: M/D HH:MM 형식', () => {
  assert.equal(R.formatTime(new Date(2026, 11, 9, 8, 5).getTime()), '12/9 08:05');
});
