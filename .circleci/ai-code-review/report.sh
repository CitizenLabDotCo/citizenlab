#!/usr/bin/env bash
# Tells the pull request how the AI code review went, as a review comment from
# the review bot. Called by the ai-code-review job in .circleci/config.yml
# after a failed step too; tested by review.test.sh next to this file.
#
# Submitting a review clears the bot's pending review request, so GitHub
# offers to request it again. Without the outcome file, the job stopped before
# it knew the pull request was one to review, so this says nothing.
#
# Needs PR_NUMBER, CIRCLE_PROJECT_USERNAME, CIRCLE_PROJECT_REPONAME and
# CIRCLE_BUILD_URL. Reads $REVIEW_WORK_DIR (default /tmp).

set -euo pipefail

work="${REVIEW_WORK_DIR:-/tmp}"
[[ -f "$work/review-outcome" ]] || exit 0
read -r outcome posted unplaced < "$work/review-outcome"

if [[ "$outcome" != "posted" ]]; then
  body="AI code review did not finish. See the build log: $CIRCLE_BUILD_URL"
elif [[ $((posted + unplaced)) -eq 0 ]]; then
  body="AI code review finished and found nothing to report."
else
  body="AI code review finished with $((posted + unplaced)) finding(s). Fix each one, or reply to say why not."
fi
body="$body Request a review from me again to run it after changes."

# Findings that couldn't be posted as inline comments. GitHub limits the
# length of a comment, so a very long list is cut at a whole line, and says so.
if [[ "$outcome" == "posted" && "$unplaced" -gt 0 ]]; then
  max=55000
  list=$(LC_ALL=C awk -v max="$max" '{ n += length($0) + 1; if (n > max) exit; print }' "$work/review-unplaced.md")
  if [[ $(wc -c < "$work/review-unplaced.md") -gt $max ]]; then
    list=$(printf '%s\n\n%s' "$list" "The list was cut short. All the findings are in the build log: $CIRCLE_BUILD_URL")
  fi
  body=$(printf '%s\n\n%s\n\n%s' "$body" \
    "$unplaced finding(s) could not be posted as inline comments, usually because the line isn't part of the diff:" "$list")
fi

gh pr review "$PR_NUMBER" --repo "$CIRCLE_PROJECT_USERNAME/$CIRCLE_PROJECT_REPONAME" --comment \
  --body "$body"
