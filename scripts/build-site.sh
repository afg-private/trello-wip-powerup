#!/usr/bin/env bash
# Builds the publishable site into _site/ (used by Cloudflare Pages and the GitHub Pages workflow).
#   Cloudflare Pages: build command "bash scripts/build-site.sh", output directory "_site",
#   environment variables TRELLO_API_KEY (+ optional TRELLO_APP_NAME, SUPPORT_EMAIL).
set -euo pipefail
cd "$(dirname "$0")/.."

node test/wip.test.js
node scripts/build-config.js --require

rm -rf _site
mkdir _site
cp -R index.html settings.html assign.html overview.html authorize.html privacy.html terms.html support.html \
  _headers css js img _site/
echo "[build-site] _site ready"
