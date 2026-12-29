#!/usr/bin/env bash
# Writes env_files/back-secret.env and env_files/front-secret.env for the e2e
# tests, with test values only. The tests do not need a real key: they answer
# for the geocoder themselves (see front/cypress/support/geocoder.ts).
#
# Usage: e2e/create_env_files.sh [--force]
set -euo pipefail

cd "$(dirname "$0")/../env_files"

for file in back-secret.env front-secret.env; do
  if [[ -e $file && ${1:-} != --force ]]; then
    echo "env_files/$file exists. Use --force to overwrite it." >&2
    exit 1
  fi
done

# The value for a setting. An empty value turns the service off.
value_for() {
  case $1 in
    SENTRY_DSN | SEGMENT_* | INTERCOM_* | USERJOT_* | OPENAI_API_KEY | MISTRAL_API_KEY) ;;
    DEFAULT_MATOMO_TENANT_SITE_ID | MATOMO_PRODUCT_SITE_ID) ;;
    AWS_REGION) echo eu-central-1 ;;
    DEFAULT_GTM_CONTAINER_ID) echo GTM-TEST1 ;;
    DEFAULT_MAPS_TILE_PROVIDER) echo 'https://tiles.example.org/{z}/{x}/{y}.png' ;;
    AZURE_OPENAI_URI) echo https://openai.example.org ;;
    *) echo e2e-test-value ;;
  esac
}

# Settings that the back end or the fake SSO service needs, and that are not in
# the example file.
extra=(
  ASSEMBLYAI_API_KEY AZURE_OPENAI_API_KEY AZURE_OPENAI_URI CLOUDFRONT_KEY_PAIR_ID
  CLOUDFRONT_PRIVATE_KEY_PATH FAKE_SSO_JWT_SECRET GOOGLE_MAPS_API_KEY
  MAILGUN_API_KEY MAILGUN_DOMAIN SCW_TEM_PROJECT_ID SCW_TEM_SECRET_KEY
  SCW_TEM_TOPIC_ARN VISITOR_HASH_SALT
)

{ sed -nE 's/^([A-Z0-9_]+)=.*/\1/p' back-secret.example.env; printf '%s\n' "${extra[@]}"; } |
  sort -u |
  while read -r name; do echo "$name=$(value_for "$name")"; done > back-secret.env

sed -E 's/^([A-Z0-9_]+)=.*/\1=/' front-secret.example.env > front-secret.env

echo "Created env_files/back-secret.env and env_files/front-secret.env"
