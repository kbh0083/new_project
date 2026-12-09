# lunch-roulette-dev

"오늘 뭐 먹지?" 룰렛 프로젝트의 Claude Code 개발 도구 플러그인입니다.

| 구성 | 이름 | 하는 일 |
|---|---|---|
| 스킬 | `lunch-roulette-dev:project-code-review` | 버그·보안·접근성·가독성 체크리스트와 리뷰 보고 형식 |
| 서브에이전트 | `lunch-roulette-dev:code-reviewer` | 위 스킬을 미리 불러와 읽기 전용으로 코드를 리뷰 |
| 훅 | PreToolUse (Bash) | Claude가 `git commit`을 실행하면 `npm run lint` → `build` → `test`를 돌리고, 실패하면 커밋을 막음 |

훅은 `package.json`이 없거나 해당 스크립트가 없으면 그 단계를 건너뜁니다. `package.json`을 읽을 수 없으면 커밋을 막습니다. Claude가 실행하는 커밋에만 적용되며, 터미널에서 직접 하는 커밋에는 적용되지 않습니다. 스테이징된 내용이 아니라 작업 트리를 검사합니다.

## 설치

저장소에는 설치 설정을 넣지 않았습니다. 각자 저장소 루트에서 Claude Code를 실행한 뒤 한 번 설치합니다. `local` 범위로 설치하면 설정이 git에 올라가지 않는 `.claude/settings.local.json`에 저장되어, 이 폴더에서만 플러그인이 켜집니다.

```
/plugin marketplace add ./ --scope local
/plugin install lunch-roulette-dev@lunch-roulette --scope local
```

터미널에서는 같은 명령을 `claude plugin ...`으로 실행합니다. 설치 후 재시작하면 적용됩니다.
