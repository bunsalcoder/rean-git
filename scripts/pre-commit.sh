#!/usr/bin/env bash
# Optional git hook: keep web/content/en/ in sync when English sources are staged.
# Install with: ./scripts/install_git_hooks.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

needs_en_sync=0
needs_site_meta=0
while IFS= read -r path; do
  case "$path" in
    docs/GIT_FROM_ZERO.md|labs/*/README.md)
      needs_en_sync=1
      needs_site_meta=1
      ;;
    scripts/chrome_partials/*|web/data/labs.json|web/locales/*|web/assets/*|web/*.html|web/content/*)
      needs_site_meta=1
      ;;
  esac
done < <(git diff --cached --name-only --diff-filter=ACMR)

if [[ "$needs_en_sync" -eq 1 ]]; then
  echo "pre-commit: English sources staged — running ./scripts/sync_en_content.sh"
  ./scripts/sync_en_content.sh

  # Stage regenerated copies so the commit stays self-consistent.
  mapfile -t synced < <(git diff --name-only -- web/content/en/)
  if [[ "${#synced[@]}" -gt 0 ]]; then
    git add -- "${synced[@]}"
  fi
fi

if [[ "$needs_site_meta" -eq 1 ]]; then
  echo "pre-commit: site sources staged — running python3 scripts/check_site_quality.py --write-site-meta"
  python3 scripts/check_site_quality.py --write-site-meta

  mapfile -t meta_synced < <(git diff --name-only -- web/sitemap.xml web/content-precache.json web/sw.js web/index.html web/learn.html web/labs.html web/lab.html web/404.html)
  if [[ "${#meta_synced[@]}" -gt 0 ]]; then
    git add -- "${meta_synced[@]}"
  fi
fi

exit 0
