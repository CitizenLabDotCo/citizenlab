#!/usr/bin/env bash
# .circleci/ai-code-review/review.test.sh — tests for review.sh and report.sh
# next to it, with stand-in `claude`, `gh` and `timeout` commands and a small
# git repository in a temp directory. Needs git and jq.
#
#   .circleci/ai-code-review/review.test.sh
#
# Set SHOW_OUTPUT=1 to print what review.sh printed in each case.
#
# Exits 0 if all tests pass, non-zero otherwise. Plain bash, no framework.

# The test data deliberately holds backticks and $ in single quotes.
# shellcheck disable=SC2016

set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REVIEW="$HERE/review.sh"
REPORT="$HERE/report.sh"

PASS=0
FAIL=0
FAILED_TESTS=()

pass() { PASS=$((PASS + 1)); echo "  ✓ $1"; }
fail() { FAIL=$((FAIL + 1)); FAILED_TESTS+=("$1"); echo "  ✗ $1" >&2; }

assert_eq() {
  local actual="$1" expected="$2" label="$3"
  if [ "$actual" = "$expected" ]; then
    pass "$label"
  else
    fail "$label"
    echo "    expected: '$expected'" >&2
    echo "    actual:   '$actual'" >&2
  fi
}

assert_contains() {
  local haystack="$1" needle="$2" label="$3"
  if [[ "$haystack" == *"$needle"* ]]; then
    pass "$label"
  else
    fail "$label"
    echo "    expected to contain: '$needle'" >&2
    echo "    actual: '$haystack'" >&2
  fi
}

assert_not_contains() {
  local haystack="$1" needle="$2" label="$3"
  if [[ "$haystack" != *"$needle"* ]]; then
    pass "$label"
  else
    fail "$label"
    echo "    expected not to contain: '$needle'" >&2
  fi
}

TEST_TMP="$(mktemp -d)"
trap 'rm -rf "$TEST_TMP"' EXIT

# Stand-ins, which log what they're given to $STUB_DIR:
# - `claude` logs its arguments and environment, prints the case's result.json
#   and exits with the status in its claude-exit file (default 0).
# - `gh pr view` and `gh pr diff` print a small pull request.
# - `gh api` logs each request body. Like GitHub, it refuses a comment on line
#   999, and a review that holds one. With STUB_API_FAIL set, it refuses
#   everything with that message.
# - `gh pr review` logs its arguments, one per line.
STUBS="$TEST_TMP/bin"
mkdir -p "$STUBS"
# review.sh runs `claude` with almost no environment, so this one finds its
# files at a fixed path instead.
CASE_DIR="$TEST_TMP/case"
cat > "$STUBS/claude" <<EOF
#!/usr/bin/env bash
if [[ "\$1" == "--version" ]]; then echo "stub"; exit 0; fi
printf '%s\\n' "\$@" > "$CASE_DIR/claude-args"
env > "$CASE_DIR/claude-env"
cat "$CASE_DIR/result.json"
exit "\$(cat "$CASE_DIR/claude-exit" 2>/dev/null || echo 0)"
EOF
cat > "$STUBS/timeout" <<'EOF'
#!/usr/bin/env bash
shift
exec "$@"
EOF
cat > "$STUBS/gh" <<'EOF'
#!/usr/bin/env bash
case "$1 $2" in
  "pr view") echo '{"number": 7, "title": "A change", "baseRefName": "master"}' ;;
  "pr diff") echo "diff --git a/a.rb b/a.rb" ;;
  "pr review") printf '%s\n' "$@" > "$STUB_DIR/gh-review" ;;
  api*)
    body=$(cat)
    endpoint="${*: -3:1}"
    echo "$body" | jq -c . >> "$STUB_DIR/gh-${endpoint##*/}"
    if [[ -n "${STUB_API_FAIL:-}" ]]; then echo "$STUB_API_FAIL" >&2; exit 1; fi
    if echo "$body" | jq -e '[.line, .comments[]?.line] | any(. == 999)' > /dev/null; then
      echo "gh: Validation Failed (HTTP 422)" >&2
      exit 1
    fi
    ;;
esac
EOF
chmod +x "$STUBS"/*

# A checkout with a symlink that stays in the repository and one that leaves it.
CHECKOUT="$TEST_TMP/checkout"
mkdir -p "$CHECKOUT"
(
  cd "$CHECKOUT"
  git init -q
  echo "puts 1" > a.rb
  ln -s a.rb inside
  ln -s /etc/hosts outside
  git add .
  git -c user.email=test@example.com -c user.name=test commit -qm init
)

ENV_COMMON=(
  PATH="$STUBS:$PATH" PR_NUMBER=7 REVIEW_MODEL=test-model
  CIRCLE_PROJECT_USERNAME=org CIRCLE_PROJECT_REPONAME=repo CIRCLE_SHA1=abc123
  CIRCLE_BUILD_URL=https://build.example/1
  ANTHROPIC_API_KEY=test-anthropic-key GH_TOKEN=test-github-token-123
  FAKE_TOKEN=secret-value-1234567890 'FAKE_PASS=pa"ss\word123'
)

# Runs review.sh then report.sh, like the job does, with the given result
# from `claude`. Extra arguments are added to the environment. Sets
# REVIEW_EXIT, REVIEW_OUT, REVIEWS, COMMENTS and REVIEW_POSTED.
run_case() {
  local result_json="$1"
  shift
  export STUB_DIR="$CASE_DIR"
  rm -rf "$STUB_DIR"
  mkdir -p "$STUB_DIR"
  echo "$result_json" > "$STUB_DIR/result.json"
  echo "started" > "$STUB_DIR/review-outcome"
  if [[ -f "$TEST_TMP/claude-exit-next" ]]; then mv "$TEST_TMP/claude-exit-next" "$STUB_DIR/claude-exit"; fi
  git -C "$CHECKOUT" checkout -q -- .
  local env=("${ENV_COMMON[@]}" STUB_DIR="$STUB_DIR" REVIEW_WORK_DIR="$STUB_DIR" "$@")
  if (cd "$CHECKOUT" && env "${env[@]}" bash "$REVIEW") > "$STUB_DIR/out" 2>&1; then
    REVIEW_EXIT=0
  else
    REVIEW_EXIT=$?
  fi
  env "${env[@]}" bash "$REPORT" >> "$STUB_DIR/out" 2>&1 || true
  REVIEW_OUT=$(cat "$STUB_DIR/out")
  # shellcheck disable=SC2001 # indents every line
  if [[ -n "${SHOW_OUTPUT:-}" ]]; then echo "$REVIEW_OUT" | sed 's/^/    | /'; fi
  REVIEWS=$(cat "$STUB_DIR/gh-reviews" 2>/dev/null || true)
  COMMENTS=$(cat "$STUB_DIR/gh-comments" 2>/dev/null || true)
  REVIEW_POSTED=$(cat "$STUB_DIR/gh-review" 2>/dev/null || true)
}

result() {
  local findings="$1" is_error="${2:-false}"
  jq -n --argjson findings "$findings" --argjson is_error "$is_error" '{
    is_error: $is_error, subtype: (if $is_error then "error_max_turns" else "success" end),
    num_turns: 4, total_cost_usd: 0.25,
    usage: {input_tokens: 10, cache_creation_input_tokens: 2000, cache_read_input_tokens: 90000},
    permission_denials: [],
    structured_output: (if $findings == null then null else {findings: $findings} end)
  }'
}

ON_DIFF='{"file": "back/a.rb", "line": 10, "summary": "Uses `x` with \"quotes\" and $HOME", "failure_scenario": "nil input crashes", "severity": "important"}'
OFF_DIFF='{"file": "front/b.ts", "line": 999, "summary": "Off the diff,\nover two lines", "failure_scenario": "n/a", "severity": "nit"}'


echo "Findings, all on lines of the diff"
run_case "$(result "[$ON_DIFF, {\"file\": \"c.rb\", \"line\": 3, \"summary\": \"Ping @someone\", \"failure_scenario\": \"x\", \"severity\": \"pre_existing\"}]")"
assert_eq "$REVIEW_EXIT" 0 "review exits 0"
assert_contains "$REVIEW_OUT" "90000 read from the cache" "prints the cache counts"
assert_eq "$(echo "$REVIEWS" | jq -s 'length')" 1 "posts them as one review"
assert_eq "$COMMENTS" "" "posts no single comments"
assert_eq "$(echo "$REVIEWS" | jq -r '[.commit_id, .event, (.comments | length)] | join(" ")')" "abc123 COMMENT 2" "on the PR's commit"
first=$(echo "$REVIEWS" | jq '.comments[0]')
assert_eq "$(echo "$first" | jq -r '[.path, .line, .side] | join(" ")')" "back/a.rb 10 RIGHT" "on the finding's file and line"
assert_eq "$(echo "$first" | jq -r .body)" "$(printf '%s\n\n%s' '**Important**: Uses `x` with "quotes" and $HOME' '**How it fails:** nil input crashes')" "keeps the finding's text as it is"
second=$(echo "$REVIEWS" | jq -r '.comments[1].body')
assert_not_contains "$second" "@someone" "doesn't mention anyone"
assert_contains "$second" "someone" "keeps the name"
assert_contains "$REVIEW_POSTED" "AI code review finished with 2 finding(s)." "closing comment gives the total"

args=$(cat "$STUB_DIR/claude-args")
assert_not_contains "$args" "Bash(" "the model can run no commands"
assert_eq "$(grep -cx "Bash" "$STUB_DIR/claude-args")" 1 "the shell is denied outright"
assert_contains "$args" "test-model" "uses the model it was given"
prompt=$(sed -n 2p "$STUB_DIR/claude-args")
assert_contains "$prompt" "code-review skill with the arguments: high." "asks for the review skill"
assert_contains "$prompt" "pull request #7" "names the pull request"
assert_contains "$prompt" "$STUB_DIR/pull-request/pull-request.diff" "points the review at the fetched diff"
assert_eq "${prompt:0:1}" "R" "doesn't start the prompt with the slash command, which loses the structured output"
assert_eq "$(cat "$STUB_DIR/pull-request/pull-request.diff")" "diff --git a/a.rb b/a.rb" "fetches the diff"
claude_env=$(cat "$STUB_DIR/claude-env")
assert_contains "$claude_env" "ANTHROPIC_API_KEY=test-anthropic-key" "Claude gets its own key"
assert_not_contains "$claude_env" "test-github-token-123" "Claude doesn't get the GitHub token"
assert_not_contains "$claude_env" "secret-value-1234567890" "Claude doesn't get the job's other secrets"
assert_eq "$(readlink "$CHECKOUT/inside")" "a.rb" "keeps a symlink inside the repository"
assert_eq "$(test -L "$CHECKOUT/outside" && echo present || echo removed)" "removed" "removes a symlink that leaves the repository"


echo "A finding on a line outside the diff"
run_case "$(result "[$ON_DIFF, $OFF_DIFF]")"
assert_eq "$REVIEW_EXIT" 0 "review exits 0"
assert_contains "$REVIEW_OUT" "Posting the findings as one review failed: gh: Validation Failed (HTTP 422)" "says why the review was refused"
assert_contains "$REVIEW_OUT" "Finding 2 was not posted: gh: Validation Failed (HTTP 422)" "says why the finding was refused"
assert_eq "$(echo "$COMMENTS" | jq -s 'length')" 2 "then posts them one at a time"
assert_contains "$REVIEW_OUT" "Findings: 2. Posted as inline comments: 1. Left for the closing comment: 1." "counts what was posted"
assert_contains "$REVIEW_POSTED" '- **Minor**, `front/b.ts:999`: Off the diff, over two lines' "lists the refused finding on one line"


echo "GitHub refuses everything"
run_case "$(result "[$ON_DIFF]")" STUB_API_FAIL="gh: Resource not accessible by integration (HTTP 403)"
assert_contains "$REVIEW_OUT" "Finding 1 was not posted: gh: Resource not accessible by integration (HTTP 403)" "the log shows the real error"
assert_contains "$REVIEW_POSTED" "1 finding(s) could not be posted as inline comments" "closing comment lists it"


echo "No findings"
run_case "$(result '[]')"
assert_eq "$REVIEW_EXIT" 0 "review exits 0"
assert_eq "$REVIEWS$COMMENTS" "" "posts no inline comments"
assert_contains "$REVIEW_POSTED" "AI code review finished and found nothing to report." "closing comment says so"


echo "A finding contains a secret"
run_case "$(result '[{"file": "a", "line": 1, "summary": "leaks secret-value-1234567890", "failure_scenario": "x", "severity": "nit"}]')"
assert_eq "$REVIEW_EXIT" 1 "review fails"
assert_contains "$REVIEW_OUT" "A finding contains the value of FAKE_TOKEN. Nothing was posted." "names the variable, not the value"
assert_eq "$REVIEWS$COMMENTS" "" "posts no inline comments"
assert_not_contains "$REVIEW_POSTED" "secret-value" "closing comment doesn't contain the secret"
assert_contains "$REVIEW_POSTED" "AI code review did not finish." "closing comment says it didn't finish"


echo "A finding contains a secret with quotes and a backslash"
run_case "$(result '[{"file": "a", "line": 1, "summary": "leaks pa\"ss\\word123", "failure_scenario": "x", "severity": "nit"}]')"
assert_eq "$REVIEW_EXIT" 1 "review fails"
assert_contains "$REVIEW_OUT" "A finding contains the value of FAKE_PASS." "catches it, and a name with PASS"


echo "The review ends without findings"
run_case "$(result null true)"
assert_eq "$REVIEW_EXIT" 1 "review fails"
assert_contains "$REVIEW_OUT" "Ended: error_max_turns." "says how it ended"
assert_contains "$REVIEW_OUT" "The review ended without a list of findings." "says why it failed"
assert_contains "$REVIEW_POSTED" "AI code review did not finish. See the build log: https://build.example/1" "closing comment links the build"


echo "Claude exits with an error"
echo 1 > "$TEST_TMP/claude-exit-next"
run_case "$(result null true)"
assert_eq "$REVIEW_EXIT" 1 "review fails"
assert_contains "$REVIEW_OUT" "Turns: 4. Cost: \$0.25." "still prints the cost"
assert_contains "$REVIEW_OUT" "The review exited with status 1." "says why it failed"


echo "A very long list of refused findings"
export STUB_DIR="$TEST_TMP/long"
mkdir -p "$STUB_DIR"
echo "posted 0 2000" > "$STUB_DIR/review-outcome"
for ((i = 0; i < 2000; i++)); do echo "- **Minor**, \`a.rb:$i\`: $(printf 'x%.0s' {1..40})"; done > "$STUB_DIR/review-unplaced.md"
env "${ENV_COMMON[@]}" STUB_DIR="$STUB_DIR" REVIEW_WORK_DIR="$STUB_DIR" bash "$REPORT"
body=$(sed -n '/^--body$/,$p' "$STUB_DIR/gh-review" | tail -n +2)
assert_contains "$body" "The list was cut short. All the findings are in the build log" "says the list was cut"
last_entry=$(echo "$body" | grep '^- ' | tail -1)
assert_contains "$last_entry" "$(printf 'x%.0s' {1..40})" "cuts at a whole line"
assert_eq "$([[ ${#body} -lt 56000 ]] && echo short || echo long)" "short" "stays under GitHub's limit"


echo "The job stopped before the review started"
export STUB_DIR="$TEST_TMP/no-outcome"
mkdir -p "$STUB_DIR"
if env "${ENV_COMMON[@]}" STUB_DIR="$STUB_DIR" REVIEW_WORK_DIR="$STUB_DIR" bash "$REPORT"; then rc=0; else rc=$?; fi
assert_eq "$rc" 0 "report exits 0"
assert_eq "$(ls "$STUB_DIR")" "" "posts nothing"


# ============================================================================
# Summary
# ============================================================================

echo ""
echo "Total: $((PASS + FAIL)) tests, $PASS passed, $FAIL failed"
if [ "$FAIL" -gt 0 ]; then
  echo "Failed tests:" >&2
  printf '  - %s\n' "${FAILED_TESTS[@]}" >&2
  exit 1
fi
exit 0
