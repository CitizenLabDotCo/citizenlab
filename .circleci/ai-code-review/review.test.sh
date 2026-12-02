#!/usr/bin/env bash
# .circleci/ai-code-review/review.test.sh — tests for review.sh and report.sh
# next to it, with stand-in `claude`, `gh` and `timeout` commands in a temp
# directory. Needs jq.
#
#   .circleci/ai-code-review/review.test.sh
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

# Stand-ins. `claude` prints the result file named by $STUB_RESULT and logs
# its arguments. `gh api` logs its request body and refuses any comment on line
# 999, as GitHub does for a line outside the diff. `gh pr review` logs its
# arguments one per line.
STUBS="$TEST_TMP/bin"
mkdir -p "$STUBS"
cat > "$STUBS/claude" <<'EOF'
#!/usr/bin/env bash
if [[ "$1" == "--version" ]]; then echo "stub"; exit 0; fi
printf '%s\n' "$@" > "$STUB_DIR/claude-args"
cat "$STUB_RESULT"
EOF
cat > "$STUBS/timeout" <<'EOF'
#!/usr/bin/env bash
shift
exec "$@"
EOF
cat > "$STUBS/gh" <<'EOF'
#!/usr/bin/env bash
if [[ "$1" == "api" ]]; then
  body=$(cat)
  echo "$body" >> "$STUB_DIR/gh-api"
  [[ $(echo "$body" | jq .line) == 999 ]] && exit 1
  exit 0
fi
if [[ "$1 $2" == "pr review" ]]; then
  printf '%s\n' "$@" > "$STUB_DIR/gh-review"
fi
EOF
chmod +x "$STUBS"/*

# Runs review.sh then report.sh against a result file, like the job does.
# Sets REVIEW_EXIT, REVIEW_OUT, API_BODIES, REVIEW_POSTED.
run_case() {
  local result_json="$1"
  export STUB_DIR="$TEST_TMP/case"
  rm -rf "$STUB_DIR"
  mkdir -p "$STUB_DIR"
  echo "$result_json" > "$STUB_DIR/result.json"
  echo "started" > "$STUB_DIR/review-outcome"
  local env=(
    PATH="$STUBS:$PATH" STUB_DIR="$STUB_DIR" STUB_RESULT="$STUB_DIR/result.json"
    REVIEW_WORK_DIR="$STUB_DIR" PR_NUMBER=7 REVIEW_MODEL=test-model
    CIRCLE_PROJECT_USERNAME=org CIRCLE_PROJECT_REPONAME=repo CIRCLE_SHA1=abc123
    CIRCLE_BUILD_URL=https://build.example/1 FAKE_TOKEN=secret-value-1234567890
  )
  if env "${env[@]}" bash "$REVIEW" > "$STUB_DIR/out" 2>&1; then REVIEW_EXIT=0; else REVIEW_EXIT=$?; fi
  env "${env[@]}" bash "$REPORT" >> "$STUB_DIR/out" 2>&1 || true
  REVIEW_OUT=$(cat "$STUB_DIR/out")
  API_BODIES=$(cat "$STUB_DIR/gh-api" 2>/dev/null || true)
  REVIEW_POSTED=$(cat "$STUB_DIR/gh-review" 2>/dev/null || true)
}

result() {
  local findings="$1" is_error="${2:-false}"
  jq -n --argjson findings "$findings" --argjson is_error "$is_error" '{
    is_error: $is_error, num_turns: 4, total_cost_usd: 0.25,
    usage: {input_tokens: 10, cache_creation_input_tokens: 2000, cache_read_input_tokens: 90000},
    permission_denials: [],
    structured_output: (if $findings == null then null else {findings: $findings} end)
  }'
}


echo "Findings, one of them outside the diff"
run_case "$(result '[
  {"file": "back/a.rb", "line": 10, "summary": "Uses `x` with \"quotes\" and $HOME", "failure_scenario": "nil input crashes", "severity": "important"},
  {"file": "front/b.ts", "line": 999, "summary": "Off the diff", "failure_scenario": "n/a", "severity": "nit"}
]')"
assert_eq "$REVIEW_EXIT" 0 "review exits 0"
assert_contains "$REVIEW_OUT" "90000 read from the cache" "prints the cache counts"
assert_contains "$REVIEW_OUT" "Findings: 2. Posted as inline comments: 1. Left for the closing comment: 1." "counts what was posted"
first=$(echo "$API_BODIES" | jq -s '.[0]')
assert_eq "$(echo "$first" | jq -r '[.path, .line, .side, .commit_id] | join(" ")')" "back/a.rb 10 RIGHT abc123" "posts the comment on the PR's commit and line"
assert_eq "$(echo "$first" | jq -r .body)" "$(printf '%s\n\n%s' '**Important**: Uses `x` with "quotes" and $HOME' '**How it fails:** nil input crashes')" "keeps the finding's text as it is"
assert_contains "$REVIEW_POSTED" "AI code review finished with 2 finding(s)." "closing comment gives the total"
assert_contains "$REVIEW_POSTED" '- **Minor**, `front/b.ts:999`: Off the diff' "closing comment lists the finding GitHub refused"

args=$(cat "$STUB_DIR/claude-args")
assert_not_contains "$args" "gh api" "the model gets no gh api permission"
assert_contains "$args" "Bash(*--no-index*)" "the model can't use git's --no-index"
assert_contains "$args" "test-model" "uses the model it was given"
prompt=$(sed -n 2p "$STUB_DIR/claude-args")
assert_contains "$prompt" "code-review skill with the arguments: high 7." "asks for the review of this pull request"
assert_eq "${prompt:0:1}" "R" "doesn't start the prompt with the slash command, which loses the structured output"


echo "No findings"
run_case "$(result '[]')"
assert_eq "$REVIEW_EXIT" 0 "review exits 0"
assert_eq "$API_BODIES" "" "posts no inline comments"
assert_contains "$REVIEW_POSTED" "AI code review finished and found nothing to report." "closing comment says so"


echo "A finding contains a secret"
run_case "$(result '[{"file": "a", "line": 1, "summary": "leaks secret-value-1234567890", "failure_scenario": "x", "severity": "nit"}]')"
assert_eq "$REVIEW_EXIT" 1 "review fails"
assert_contains "$REVIEW_OUT" "A finding contains the value of FAKE_TOKEN. Nothing was posted." "names the variable, not the value"
assert_eq "$API_BODIES" "" "posts no inline comments"
assert_not_contains "$REVIEW_POSTED" "secret-value" "closing comment doesn't contain the secret"
assert_contains "$REVIEW_POSTED" "AI code review did not finish." "closing comment says it didn't finish"


echo "The review fails"
run_case "$(result null true)"
assert_eq "$REVIEW_EXIT" 1 "review fails"
assert_contains "$REVIEW_OUT" "The review ended without a list of findings." "says why"
assert_contains "$REVIEW_POSTED" "AI code review did not finish. See the build log: https://build.example/1" "closing comment links the build"


echo "The job stopped before the review started"
export STUB_DIR="$TEST_TMP/no-outcome"
mkdir -p "$STUB_DIR"
env PATH="$STUBS:$PATH" STUB_DIR="$STUB_DIR" REVIEW_WORK_DIR="$STUB_DIR" PR_NUMBER=7 \
  CIRCLE_PROJECT_USERNAME=org CIRCLE_PROJECT_REPONAME=repo CIRCLE_BUILD_URL=x bash "$REPORT"
assert_eq "$?" 0 "report exits 0"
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
