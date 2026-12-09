# 핸드오프 (2026-12-09)

다음 세션의 Claude가 이 파일을 읽고 이어서 작업한다. 프로젝트 구조, 명령, 규칙은 `CLAUDE.md`에 있으니 먼저 읽는다. 이 파일에는 CLAUDE.md에 없는 "지금 어디까지 왔고 다음에 무엇을 할지"만 적는다.

## 현재 상태

- 커밋: `86a5845` 초기 커밋 → `ab9fbc8` 스킬·에이전트·훅을 플러그인으로 이동. 작업 트리는 깨끗하다(이 파일만 커밋 안 됨).
- `npm run check`(lint/build/test 15개) 통과.
- 플러그인 `lunch-roulette-dev`가 **local 범위**로 설치되어 켜져 있다(`.claude/settings.local.json`, git 미추적). 리뷰어 `lunch-roulette-dev:code-reviewer`, 스킬 `lunch-roulette-dev:project-code-review`, 커밋 전 훅 모두 실제 세션에서 동작 확인함. 커밋하면 훅이 lint→build→test를 돌린다.

## 지금까지 한 일 (요약)

1. MVP: 인터뷰 → 원형 돌림판 룰렛(`index.html` 한 파일) 구현.
2. 2차 개선(플랜 모드): 소리·진동, 최근 결과 3개 자동 제외, 돌림판 최대 10칸(`MAX_SLOTS`) + "🔀 다른 메뉴로 섞기".
3. 검증 도구: 계산 로직을 `roulette.js`로 분리, 의존성 없는 lint/build/test, 리뷰 스킬·리뷰 에이전트·커밋 전 훅 → 이후 플러그인으로 묶음.
4. 리뷰어로 여러 번 리뷰. 플러그인 관련 지적은 모두 고쳤다. **index.html 지적은 아직 하나도 고치지 않았다** (아래 할 일).

## 사용자가 정한 것 (바꾸지 말 것)

- 메뉴 추가/삭제 기능은 넣지 않는다. 메뉴는 `roulette.js`의 카테고리별 고정 메뉴만.
- 스타일: 크림 배경 + 주황 강조, 파스텔 칸, 이모지, 모바일 우선. (대비 개선은 이 톤 안에서 색을 진하게 하는 정도로)
- 배포(GitHub Pages 등)는 아직 하지 않는다.
- 도구는 Node 기본 기능만 쓴다(npm 패키지 설치 없음).
- 대화는 한국어로. 큰 변경 전에는 계획을 보여 주고 확인받는 흐름을 선호한다.

## 다음 할 일: index.html 리뷰 지적 수정

사용자에게 "고칠까요?"라고 물어본 상태에서 세션이 끝났다. 시작하기 전에 범위를 한 번 확인받는다. 줄 번호는 `ab9fbc8` 기준.

### 1순위: 동작 오류
1. **localStorage 접근 보호** — 197-198(맨 위 getItem), 401(addHistory), 434(clearHistory), 441, 450의 직접 호출이 try 없이 쓰인다. 쿠키 차단 시 197에서 스크립트 전체가 멈추고, setItem 실패 시 `showResult` 중간에 예외가 나서 `update()`가 안 돌아 "돌리기!" 버튼이 disabled로 남는다. → `storageGet/storageSet/storageRemove` try/catch 헬퍼로 통일. `frame()`에서 `showResult` 뒤 `update()`가 예외와 무관하게 돌도록.
2. **저장된 기록 검증** — `loadHistory()`(395-396)가 배열 여부·필드를 확인하지 않아 `{}`, `[null]` 등이면 200줄 `.slice/.map`에서 앱이 안 뜬다. → `roulette.js`에 순수 함수(예: `sanitizeHistory`: 배열만, `typeof name === 'string' && Number.isFinite(at)` 항목만)를 두고 테스트 추가.
3. **"기록 지우기" 후에도 최근 메뉴 제외가 남음** — `recentSet`(200)이 const라 기록을 지워도 그대로. → `let`으로 바꾸고 지울 때 비운 뒤 `refreshWheel(); update();`. 돌리는 중엔 기록 지우기를 막는다.
4. (사소) "이거 빼고 다시"가 후보 1개일 때 꺼지지만, 최근 제외가 풀리면 실제로는 뺄 수 있는 경우가 있다 — 당첨 메뉴를 excluded에 넣었다고 가정하고 `buildPool` 결과로 판단.

### 2순위: 접근성
5. 소리 버튼(136): `aria-label="소리"`, `aria-pressed` 갱신, 44px.
6. 캔버스(146): `role="img"` + 현재 `wheelItems`로 `aria-label` 갱신. 결과(155): `aria-live="polite"`.
7. 카테고리 칩(222): `aria-pressed`. 또 칩/섞기 버튼을 누를 때마다 DOM을 다시 만들어(`renderCategories`, 299 `rem.innerHTML = ''`) 키보드 포커스가 사라진다 → 처음에 한 번 만들고 상태만 토글.
8. 대비: `--muted`(14, #9C8A7A, 약 3.2:1) → #7A6858 정도. 흰 글자+주황 버튼(약 2.6:1), 네이버 버튼 흰 글자(약 2.3:1)도 개선.
9. 작은 버튼("섞기", "제외 초기화", "기록 지우기")에 최소 44px 높이.
10. `prefers-reduced-motion`: 회전 시간(358, 4200ms) 단축, `.result.show` 애니메이션 끄기.

### 3순위: 사소한 것 (원하면)
- `drawWheel`이 매 프레임 `getElementById('emptyMsg')`·`clientWidth` 조회 → 미리 캐시.
- `Math.PI * 2`와 `TAU` 혼용 → `TAU`로 통일.
- 화면 쪽 `topUpWheel()`이 `R.topUpWheel`과 이름이 같음 → 예: `fillWheelGaps()`.
- 테스트: `buildPool`/`topUpWheel`이 입력을 바꾸지 않는지, 칸 1개일 때 `pointerIndex`.
- CLAUDE.md 상태 흐름 설명 보정: 최근 제외는 체크박스가 켜졌을 때만, 돌아가는 동안에도 소리 버튼·기록 지우기는 동작.
- lint 규칙 보강: `innerHTML = x`/문자열 연결도 잡기, `<script type=...>`도 검사.

### 진행 순서 제안
1~4 수정 + 테스트 추가 → `npm run check` → `lunch-roulette-dev:code-reviewer`로 리뷰 → 커밋(훅이 검사) → 5~10 → 리뷰 → 커밋. 브라우저(`open index.html`)에서 사용자에게 직접 확인을 부탁한다(지금까지 실제 화면은 사용자만 봤다).

## 알아 둘 것

- 새 에이전트/플러그인 에이전트는 Claude Code를 재시작해야 인식된다. `/agents` 명령은 없어졌다.
- 리뷰어는 실행할 때마다 조금씩 다른 항목을 찾는다. 고칠 때는 위 목록 전체를 기준으로 한다.
- 훅 동작을 시험할 때는 테스트 하나를 일부러 실패시키고 `git commit --dry-run`으로 막히는지 본 뒤 테스트 파일을 원래대로 되돌린다.
- 사용자 홈에 `~/.codex/config.toml`이 있다. Codex 설정을 가져오려면 `/import`를 쓰면 된다고 안내만 해 두었고 사용자는 아직 하지 않았다.
