#!/bin/bash
# Claude Code PreToolUse 훅: Claude가 `git commit`을 실행하기 전에 lint → build → test를 돌린다.
# 하나라도 실패하면 exit 2로 커밋을 막고, 실패 내용을 Claude에게 돌려준다.
input=$(cat)

command=$(printf '%s' "$input" | node -e '
let s = "";
process.stdin.on("data", d => (s += d)).on("end", () => {
  try { process.stdout.write(JSON.parse(s).tool_input?.command ?? ""); } catch {}
});')

# git commit 명령이 아니면 아무것도 하지 않는다 (예: git status, echo "git commit" 은 통과)
if ! printf '%s' "$command" | grep -Eq '(^|[;&|[:space:]])git([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:]][^[:space:]]*)?)*[[:space:]]+commit([[:space:]]|$)'; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0

for step in lint build test; do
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
