#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
legacy_url='https://vansh0sharma.github.io/scram-website'
site_url='https://scram-preview.test'
pages_url_pattern='^https://([a-z0-9-]+\.)?([a-z0-9-]+\.pages\.dev)/?$'

if [[ -n ${CF_PAGES_URL:-} ]]; then
  if [[ ! $CF_PAGES_URL =~ $pages_url_pattern ]]; then
    printf 'Unexpected Cloudflare Pages deployment URL.\n' >&2
    exit 1
  fi
  # Cloudflare supplies a deployment URL. Use its project host as the canonical URL.
  site_url="https://${BASH_REMATCH[2]}"
elif [[ ${CF_PAGES:-} == 1 ]]; then
  printf 'Cloudflare Pages did not supply CF_PAGES_URL.\n' >&2
  exit 1
fi

stage=$(mktemp -d "${TMPDIR:-/tmp}/scram-pages-build.XXXXXX")
mkdir -p "$stage/docs" "$stage/assets"

for path in index.html docs/ollama-verification.html robots.txt sitemap.xml; do
  sed -e "s|${legacy_url//./\\.}|$site_url|g" \
    -e 's|docs/ollama-verification\.html|docs/ollama-verification|g' \
    "$path" > "$stage/$path"
done
cp app.js style.css hosting/404.html hosting/_headers "$stage/"
cp assets/{mark,traces}.svg assets/{breaker-isolated,breaker-small,flow-crop,flow-small,local-crop,local-small}.webp \
  assets/social-preview.png assets/{geist,mono}.woff2 assets/Inter_{400Regular,700Bold}.woff \
  assets/{OFL,geist-license,mono-license}.txt "$stage/assets/"

if [[ -n ${CF_PAGES_COMMIT_SHA:-} ]]; then
  if [[ ! $CF_PAGES_COMMIT_SHA =~ ^[a-f0-9]{40}$ ]]; then
    printf 'Unexpected Cloudflare Pages commit SHA.\n' >&2
    exit 1
  fi
  printf '%s\n' "$CF_PAGES_COMMIT_SHA" > "$stage/revision.txt"
fi

if [[ -e dist || -L dist ]]; then
  previous=$(mktemp -d "${TMPDIR:-/tmp}/scram-pages-previous.XXXXXX")
  mv dist "$previous/dist"
  printf 'Previous output preserved at %s\n' "$previous/dist"
fi
mv "$stage" dist
printf 'Built dist for %s\n' "$site_url"
