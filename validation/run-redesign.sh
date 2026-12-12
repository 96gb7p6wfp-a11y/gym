#!/usr/bin/env bash
# Pin the tested revision on the reviewer branch after the product branch push.
set -euo pipefail
cd "$(dirname "$0")/.."
qa_branch=codex/setline-redesign-verification
product_branch=codex/setline-athlete-redesign
base=69c29e7b76f53762a2181df99f15268dea65ca7f
revision="${1:?Supply the complete frozen product commit SHA}"
[[ "$revision" =~ ^[0-9a-f]{40}$ ]]
test "$revision" != "$base"
test "$(git branch --show-current)" = "$qa_branch"
test -z "$(git status --porcelain --untracked-files=no)"
git merge-base --is-ancestor "$base" "$revision"
test "$(git ls-remote origin "refs/heads/$product_branch" | cut -f1)" = "$revision"
test "$(git ls-remote origin "refs/heads/$qa_branch" | cut -f1)" = "$(git rev-parse HEAD)"
if [[ "$(cat validation/CANDIDATE_SHA)" == "$revision" ]]; then
  echo "This revision is already pinned. Review its existing run." >&2
  exit 1
fi
printf '%s\n' "$revision" > validation/CANDIDATE_SHA
git add validation/CANDIDATE_SHA
git commit -m "Verify Setline redesign $revision"
git push origin "HEAD:refs/heads/$qa_branch"
gh run list --branch "$qa_branch" --commit "$(git rev-parse HEAD)" --limit 1
