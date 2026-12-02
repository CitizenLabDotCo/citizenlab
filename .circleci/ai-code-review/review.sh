#!/usr/bin/env bash
# Runs Claude Code's code review on one pull request and posts each finding as
# an inline comment from the review bot. Called by the ai-code-review job in
# .circleci/config.yml; tested by review.test.sh next to this file.
#
# Needs PR_NUMBER, REVIEW_MODEL, CIRCLE_PROJECT_USERNAME,
# CIRCLE_PROJECT_REPONAME and CIRCLE_SHA1, plus `claude`, `gh` and `jq`.
# Writes its outcome to $REVIEW_WORK_DIR/review-outcome (default /tmp), which
# report.sh reads.

set -euo pipefail

work="${REVIEW_WORK_DIR:-/tmp}"
result="$work/review-result.json"
findings="$work/review-findings.json"
unplaced_list="$work/review-unplaced.md"

claude --version

# Public logs (2): the session's result is written to a file and only the
# findings and token counts are printed. A streamed or verbose format would
# put overlay content in a public build log. If the repo goes private, add
# `--output-format stream-json --verbose` and store the transcript as an
# artifact.
# Public logs (3): the first half of --append-system-prompt can go too.

# The review prints nothing until it ends, so this keeps CircleCI from
# stopping the step for being silent. It also means CircleCI never stops a
# review that hangs: `timeout` below does that. The sleep gets no output
# stream, so one still running when this script ends can't keep the step open.
( while sleep 300 > /dev/null 2>&1; do echo "Review still running..."; done ) &
heartbeat=$!
trap 'pkill -P "$heartbeat" 2>/dev/null || true; kill "$heartbeat" 2>/dev/null || true' EXIT

# The pull request's text is untrusted input to the review, so the session
# gets only what it needs: read-only git and reading the pull request. It
# can't post anything: it returns its findings in a fixed shape and this
# script posts them. --strict-mcp-config stops the overlay's MCP servers from
# starting. The denied reads and git options keep it away from the job's
# environment variables and credentials, which hold the tokens this job runs
# with.
#
# The prompt asks for the skill instead of starting with `/code-review`: a
# prompt that starts with the slash command runs the skill in its own context,
# and the session then ends without returning the structured output.
schema='{"type":"object","required":["findings"],"properties":{"findings":{"type":"array","items":{"type":"object","required":["file","line","summary","failure_scenario","severity"],"properties":{"file":{"type":"string"},"line":{"type":"integer"},"summary":{"type":"string"},"failure_scenario":{"type":"string"},"severity":{"type":"string","enum":["important","pre_existing","nit"]}}}}}}'
timeout 30m claude -p "Run the code-review skill with the arguments: high $PR_NUMBER. When it has finished, return every finding it reported in the structured output, unchanged, with an empty list if there are none." \
  --model "$REVIEW_MODEL" \
  --strict-mcp-config \
  --output-format json \
  --json-schema "$schema" \
  --allowedTools "Skill(code-review)" "Read" "Grep" "Glob" \
    "Bash(git diff:*)" "Bash(git log:*)" "Bash(git show:*)" "Bash(git blame:*)" \
    "Bash(git status:*)" "Bash(git merge-base:*)" "Bash(git rev-parse:*)" \
    "Bash(git cat-file:*)" "Bash(git ls-files:*)" \
    "Bash(gh pr view:*)" "Bash(gh pr diff:*)" "Bash(gh repo view:*)" \
  --disallowedTools "Read(//proc/**)" "Read(//sys/**)" "Read(~/.ssh/**)" \
    "Read(~/.config/**)" "Read(~/.gitconfig)" "Read(~/.git-credentials)" \
    "Bash(*--no-index*)" "Bash(*--contents*)" "Bash(*--output*)" \
  --append-system-prompt "Your findings are posted as comments on a public pull request and printed to a public build log. The project's Claude configuration (everything under .claude/ and every CLAUDE.md) is private. Cite rule IDs where they apply, but never quote or closely paraphrase that configuration and never print its contents. Do not post comments yourself: you have no way to, and the job posts your findings for you. Return every finding in the structured output, with an empty list if there are none. For each finding, 'file' is the path from the repository root and 'line' is a line number in the pull request's version of that file, on a line the pull request adds or changes where possible." \
  > "$result"

jq -r '"Turns: \(.num_turns). Cost: $\(.total_cost_usd). Input tokens: \(.usage.input_tokens) new, \(.usage.cache_creation_input_tokens) written to the cache, \(.usage.cache_read_input_tokens) read from the cache. Commands refused: \(.permission_denials | length)."' \
  "$result"

if ! jq -e '.is_error == false and (.structured_output.findings | type == "array")' "$result" > /dev/null; then
  echo "The review ended without a list of findings."
  exit 1
fi
jq '.structured_output.findings' "$result" > "$findings"

# The findings are about to become public. Stop if one contains the value of a
# secret this job holds.
for name in $(compgen -e | grep -E 'TOKEN|KEY|SECRET|PASSWORD' || true); do
  value="${!name}"
  if [[ ${#value} -ge 16 ]] && grep -qF -- "$value" "$findings"; then
    echo "A finding contains the value of $name. Nothing was posted."
    exit 1
  fi
done
cat "$findings"

# One request per finding: GitHub refuses a comment on a line that isn't part
# of the diff, and that must not lose the other findings. Refused ones go into
# the closing review comment instead.
comments="repos/$CIRCLE_PROJECT_USERNAME/$CIRCLE_PROJECT_REPONAME/pulls/$PR_NUMBER/comments"
labels='{"important": "Important", "pre_existing": "Already there before this change", "nit": "Minor"}'
total=$(jq length "$findings")
posted=0
unplaced=0
: > "$unplaced_list"
for ((i = 0; i < total; i++)); do
  if jq --argjson i "$i" --argjson labels "$labels" --arg sha "$CIRCLE_SHA1" \
    '.[$i] | {commit_id: $sha, path: .file, line: .line, side: "RIGHT",
      body: "**\($labels[.severity])**: \(.summary)\n\n**How it fails:** \(.failure_scenario)"}' "$findings" \
    | gh api --method POST "$comments" --input - > /dev/null 2>&1; then
    posted=$((posted + 1))
  else
    unplaced=$((unplaced + 1))
    jq -r --argjson i "$i" --argjson labels "$labels" \
      '.[$i] | "- **\($labels[.severity])**, `\(.file):\(.line)`: \(.summary) **How it fails:** \(.failure_scenario)"' \
      "$findings" >> "$unplaced_list"
  fi
done
echo "Findings: $total. Posted as inline comments: $posted. Left for the closing comment: $unplaced."
echo "posted $posted $unplaced" > "$work/review-outcome"
