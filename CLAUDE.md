# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

"오늘 뭐 먹지?" 메뉴 룰렛. 빌드 도구·서버·npm 의존성이 없는 정적 웹앱이다. `index.html`을 브라우저로 바로 열면 실행된다(`open index.html`). 사용자와의 대화와 코드 주석, 화면 문구는 한국어로 쓴다.

## 명령

Node 22 이상이 필요하다(`npm test`의 glob 패턴이 Node 21+ 기능). 설치할 패키지는 없다.

```bash
npm run check   # lint → build → test 전부
npm run lint    # scripts/lint.js: JS 문법 + 금지 규칙 + HTML 검사
npm run build   # scripts/build.js: dist/에 index.html, roulette.js 복사
npm test        # node --test "test/*.test.js"
node --test --test-name-pattern="spinEnd" "test/*.test.js"   # 테스트 하나만
```

## 구조

- **`roulette.js`**: 화면과 무관한 순수 계산 로직(메뉴 데이터 `MENUS`, 후보 만들기 `buildPool`, 돌림판 고르기 `pickWheel`/`topUpWheel`, 당첨 칸 계산 `spinEnd`/`pointerIndex`). IIFE로 감싸서 브라우저에서는 `window.Roulette`, Node에서는 `module.exports`로 내보낸다. 난수가 필요한 함수는 `rand`를 인자로 받아 테스트에서 시드를 고정한다. 입력 배열과 Set을 바꾸지 않는다.
- **`index.html`**: HTML, CSS와 화면 로직(캔버스 그리기, Web Audio 소리, 이벤트, localStorage)이 한 파일에 있다. `<script src="roulette.js">`를 먼저 불러온 뒤 인라인 스크립트에서 `const R = window.Roulette`로 사용한다. 새 계산 로직은 여기가 아니라 `roulette.js`에 넣고 테스트를 추가한다.
- **상태 흐름**(index.html): 선택 카테고리 `selected` → `poolInfo()`가 `R.buildPool`로 후보를 만든다. 이때 `excluded`("이거 빼고 다시")와 `recentSet`(최근 결과 3개, 페이지 로드 때 한 번만 계산)을 뺀다. → `wheelItems`(최대 `MAX_SLOTS`=10개를 무작위로 골라 돌림판에 올린 것) → `spin()`. 돌아가는 동안(`spinning`)에는 모든 조작을 막는다.
- **각도 기준**: `drawWheel()`은 칸 i를 `rotation + i*seg - π/2`(위쪽부터)에서 그리고, `R.pointerIndex()`도 같은 기준으로 위쪽 화살표 아래 칸을 계산한다. 한쪽을 바꾸면 반드시 다른 쪽도 함께 바꿔야 결과와 화살표가 맞는다.
- **저장소**: localStorage 키 `lunch-roulette-history`(최근 결과 10개), `lunch-roulette-skip-recent`, `lunch-roulette-sound`.

## 린트 규칙 (scripts/lint.js)

`innerHTML`에 템플릿 리터럴로 값 끼워 넣기, `console.log`, `debugger`, `var`, `eval`, 줄 끝 공백을 금지한다. 또 `getElementById('x')`로 찾는 id가 HTML에 실제로 있는지, `target="_blank"` 링크에 `rel="noopener"`가 있는지 검사한다. 사용자나 저장소에서 온 값은 `textContent`로 넣는다.

## Claude Code 설정 (.claude/)

- **훅** `hooks/pre-commit-check.sh`(PreToolUse/Bash): Claude가 `git commit`을 실행하면 lint → build → test를 돌리고, 실패하면 exit 2로 커밋을 막는다. 스테이징된 내용이 아니라 작업 트리를 검사한다.
- **스킬** `skills/project-code-review`: 이 프로젝트의 리뷰 체크리스트(버그, 보안, 접근성·모바일, 가독성·성능)와 보고 형식.
- **에이전트** `agents/code-reviewer`: 위 스킬을 미리 불러오는 읽기 전용 리뷰어.
- 에이전트나 스킬 파일의 frontmatter `description`이 따옴표로 시작하면 값 전체를 따옴표로 감싸야 한다. 그렇지 않으면 YAML 오류로 로드되지 않는다. 새 에이전트는 Claude Code를 재시작해야 인식된다.
