// 오늘 뭐 먹지? 룰렛 — 화면과 무관한 계산 로직
// 브라우저에서는 window.Roulette, Node(테스트)에서는 require('./roulette.js')로 사용한다.
(function (root) {
  'use strict';

  const MENUS = {
    '한식': [['김치찌개', '🍲'], ['된장찌개', '🥘'], ['비빔밥', '🍚'], ['불고기', '🥩'], ['삼겹살', '🥓'], ['제육볶음', '🌶️'], ['냉면', '🍜'], ['국밥', '🍲']],
    '중식': [['짜장면', '🍜'], ['짬뽕', '🌶️'], ['탕수육', '🍖'], ['마라탕', '🥵'], ['볶음밥', '🍳'], ['양꼬치', '🍢']],
    '일식': [['초밥', '🍣'], ['라멘', '🍜'], ['돈가스', '🍱'], ['우동', '🍥'], ['규동', '🍚'], ['회덮밥', '🐟']],
    '양식': [['파스타', '🍝'], ['피자', '🍕'], ['스테이크', '🥩'], ['리조또', '🍚'], ['샐러드', '🥗']],
    '분식': [['떡볶이', '🌶️'], ['김밥', '🍙'], ['라면', '🍜'], ['순대', '🌭'], ['튀김', '🍤']],
    '패스트푸드': [['햄버거', '🍔'], ['치킨', '🍗'], ['핫도그', '🌭'], ['타코', '🌮']],
  };
  const MAX_SLOTS = 10; // 돌림판에 올릴 최대 메뉴 수 (글자가 잘 보이도록)
  const RECENT_COUNT = 3; // 자동으로 뺄 최근 결과 수
  const TAU = Math.PI * 2;

  // 원본을 바꾸지 않고 섞은 새 배열을 돌려준다 (Fisher–Yates)
  function shuffle(arr, rand = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 선택한 카테고리에서 추첨 후보를 만든다.
  // 최근 메뉴를 빼서 후보가 0개가 되면 최근 제외는 무시한다.
  function buildPool({ menus = MENUS, selected, excluded = new Set(), recent = new Set(), skipRecent = false }) {
    const base = [];
    for (const cat of Object.keys(menus)) {
      if (!selected.has(cat)) continue;
      for (const [name, emoji] of menus[cat]) {
        if (!excluded.has(name)) base.push({ name, emoji });
      }
    }
    if (!skipRecent) return { pool: base, recentCount: 0 };
    const filtered = base.filter(item => !recent.has(item.name));
    if (!filtered.length) return { pool: base, recentCount: 0 };
    return { pool: filtered, recentCount: base.length - filtered.length };
  }

  // 후보 중에서 최대 max개를 무작위로 골라 돌림판에 올린다
  function pickWheel(pool, max = MAX_SLOTS, rand = Math.random) {
    return shuffle(pool, rand).slice(0, max);
  }

  // 돌림판의 빈자리를 아직 안 올라간 후보로 채운 새 배열을 돌려준다
  function topUpWheel(wheel, pool, max = MAX_SLOTS, rand = Math.random) {
    const onWheel = new Set(wheel.map(i => i.name));
    const rest = shuffle(pool.filter(i => !onWheel.has(i.name)), rand);
    const out = wheel.slice();
    while (out.length < max && rest.length) out.push(rest.pop());
    return out;
  }

  // 회전값 rot일 때 위쪽 화살표가 가리키는 칸 번호 (칸 n개)
  function pointerIndex(rot, n) {
    const seg = TAU / n;
    return Math.floor(((((-rot) % TAU) + TAU) % TAU) / seg) % n;
  }

  // target 칸에 멈추도록 최종 회전값을 계산한다.
  // offsetFrac(0~1): 칸 안에서 멈출 위치. turns: 최소 회전 바퀴 수.
  function spinEnd(rotation, n, target, offsetFrac, turns = 6) {
    const seg = TAU / n;
    const desired = ((TAU - (target * seg + offsetFrac * seg)) % TAU + TAU) % TAU;
    const base = rotation - (((rotation % TAU) + TAU) % TAU);
    return base + TAU * turns + desired;
  }

  function mapLinks(name) {
    const q = encodeURIComponent(`${name} 맛집`);
    return {
      naver: `https://map.naver.com/p/search/${q}`,
      kakao: `https://map.kakao.com/?q=${q}`,
    };
  }

  function formatTime(ts) {
    const d = new Date(ts);
    const pad = v => String(v).padStart(2, '0');
    return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  const api = { MENUS, MAX_SLOTS, RECENT_COUNT, TAU, shuffle, buildPool, pickWheel, topUpWheel, pointerIndex, spinEnd, mapLinks, formatTime };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Roulette = api;
})(this);
