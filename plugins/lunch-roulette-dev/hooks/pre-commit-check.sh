#!/bin/bash
# Claude Code PreToolUse 훅: Claude가 `git commit`을 실행하기 전에 lint → build → test를 돌린다.
# 하나라도 실패하면 exit 2로 커밋을 막고, 실패 내용을 Claude에게 돌려준다.
# 한계: 스테이징된 내용이 아니라 작업 트리를 검사한다.
input=$(cat)

if ! command -v node >/dev/null 2>&1; then
  # exit 1은 커밋을 막지 않고 경고만 보여 준다
  echo "커밋 전 검사를 건너뜀: node를 찾을 수 없습니다" >&2
  exit 1
fi

# 첫 줄: 훅 입력의 cwd, 나머지: 실행하려는 명령
parsed=$(printf '%s' "$input" | node -e '
let s = "";
process.stdin.on("data", d => (s += d)).on("end", () => {
  try {
    const j = JSON.parse(s);
    process.stdout.write((j.cwd ?? "") + "\n" + (j.tool_input?.command ?? ""));
  } catch {}
});')
cwd=${parsed%%$'\n'*}
command=${parsed#*$'\n'}
[ "$parsed" = "$cwd" ] && command=""

# git commit 명령이 아니면 아무것도 하지 않는다 (예: git status, echo "git commit" 은 통과)
if ! printf '%s' "$command" | grep -Eq '(^|[;&|([:space:]])([^[:space:];&|()]*/)?git([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:]][^[:space:]]*)?)*[[:space:]]+commit([[:space:]]|$)'; then
  exit 0
fi

# 검사할 프로젝트 루트: CLAUDE_PROJECT_DIR → 훅 입력 cwd의 git 루트 → cwd
root="$CLAUDE_PROJECT_DIR"
if [ -z "$root" ] && [ -n "$cwd" ]; then
  root=$(git -C "$cwd" rev-parse --show-toplevel 2>/dev/null || printf '%s' "$cwd")
fi
if [ -z "$root" ] || ! cd "$root"; then
  echo "커밋 전 검사 실패: 프로젝트 폴더를 찾을 수 없습니다 (${root:-알 수 없음})" >&2
  exit 2
fi

# package.json이 없는 프로젝트는 검사할 것이 없으므로 통과
[ -f package.json ] || exit 0

for step in lint build test; do
  # 0: 스크립트 있음, 1: 없음(건너뜀), 3: package.json을 읽을 수 없음(차단)
  node -e '
    let p;
    try { p = JSON.parse(require("fs").readFileSync("package.json", "utf8")); } catch { process.exit(3); }
    process.exit(p.scripts?.[process.argv[1]] ? 0 : 1);
  ' "$step"
  case $? in
    0) ;;
    1) continue ;;
    *)
      echo "커밋 전 검사 실패: package.json을 읽을 수 없습니다 (JSON 형식 확인)" >&2
      exit 2
      ;;
  esac
  if ! output=$(npm run -s "$step" 2>&1); then
    {
      echo "커밋 전 검사 실패: npm run $step"
      echo "$output" | tail -40
      echo ""
      echo "문제를 고친 뒤 다시 커밋하세요."
    } >&2
    exit 2
  fi
done

exit 0
