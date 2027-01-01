#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
target=dist
case "${1:-}" in
  '') ;;
  --review) target=dist-review ;;
  *) printf 'Usage: bash scripts/build.sh [--review]\n' >&2; exit 2 ;;
esac
approved_legal=${SCRAM_APPROVED_LEGAL_DIR:-}
if [[ $target == dist-review ]]; then
  approved_legal=''
fi
if grep -Eq '^[[:space:]]*enabled:[[:space:]]*true[[:space:]]*,' assets/js/analytics-config.js &&
  [[ -z $approved_legal ]]; then
  printf 'Analytics activation requires an approved production privacy and terms build.\n' >&2
  exit 2
fi
if [[ -n $approved_legal ]]; then
  for name in privacy terms; do
    file="$approved_legal/$name.html"
    if [[ ! -f $file ]] || grep -Eqi 'OWNER REVIEW REQUIRED|requires? owner confirmation|remain(s)? for owner review|noindex|scram-review' "$file" ||
      ! grep -Fq "https://getscram.netlify.app/$name" "$file"; then
      printf 'Expected an approved, indexable %s page on the production canonical URL.\n' "$name" >&2
      exit 2
    fi
  done
fi
stage=$(mktemp -d "${TMPDIR:-/tmp}/scram-netlify-build.XXXXXX")
mkdir -p "$stage/docs" "$stage/releases" "$stage/downloads/v0.1.2" "$stage/assets/js"
cp index.html contact.html app.js style.css robots.txt sitemap.xml favicon.ico "$stage/"
cp docs/{index,ollama-verification}.html "$stage/docs/"
cp releases/v0.1.2.html "$stage/releases/"
archive=scram-0.1.2-linux-x86_64.tar.gz
(
  cd downloads/v0.1.2
  if command -v sha256sum >/dev/null; then
    sha256sum -c "$archive.sha256"
  else
    shasum -a 256 -c "$archive.sha256"
  fi
)
cp "downloads/v0.1.2/$archive" "downloads/v0.1.2/$archive.sha256" "$stage/downloads/v0.1.2/"
cp hosting/{404.html,_headers,_redirects} "$stage/"
cp assets/{mark,traces}.svg assets/{breaker-isolated,breaker-small,flow-crop,flow-small,local-crop,local-small}.webp \
  assets/social-preview.png assets/{geist,mono}.woff2 assets/Inter_{400Regular,700Bold}.woff \
  assets/{OFL,geist-license,mono-license}.txt "$stage/assets/"
cp assets/js/{analytics-config,analytics-events,analytics,consent}.js "$stage/assets/js/"

if [[ $target == dist-review ]]; then
  cp review/{privacy,terms}.html "$stage/"
  cat hosting/legal-redirects >> "$stage/_redirects"
  for page in index.html contact.html 404.html docs/index.html docs/ollama-verification.html releases/v0.1.2.html; do
    sed -e 's|</head>|  <meta name="scram-review" content="true">\n  <meta name="robots" content="noindex">\n</head>|' \
        -e 's|<a href="/#privacy">Privacy</a>|<a href="/privacy">Privacy</a> <a href="/terms">Terms</a>|' \
        "$stage/$page" > "$stage/$page.review"
    mv "$stage/$page.review" "$stage/$page"
  done
  printf '\n/*\n  X-Robots-Tag: noindex\n' >> "$stage/_headers"
elif [[ -n $approved_legal ]]; then
  cp "$approved_legal"/{privacy,terms}.html "$stage/"
  cat hosting/legal-redirects >> "$stage/_redirects"
  for page in index.html contact.html 404.html docs/index.html docs/ollama-verification.html releases/v0.1.2.html privacy.html terms.html; do
    sed -e 's|</head>|  <meta name="scram-legal" content="true">\n</head>|' \
        -e 's|<a href="/#privacy">Privacy</a>|<a href="/privacy">Privacy</a> <a href="/terms">Terms</a>|' \
        "$stage/$page" > "$stage/$page.approved"
    mv "$stage/$page.approved" "$stage/$page"
  done
  sed 's|</urlset>|  <url><loc>https://getscram.netlify.app/privacy</loc></url>\n  <url><loc>https://getscram.netlify.app/terms</loc></url>\n</urlset>|' \
    "$stage/sitemap.xml" > "$stage/sitemap.approved"
  mv "$stage/sitemap.approved" "$stage/sitemap.xml"
fi
if [[ $target == dist && -n ${COMMIT_REF:-} && $COMMIT_REF =~ ^[a-f0-9]{40}$ ]]; then
  printf '%s\n' "$COMMIT_REF" > "$stage/revision.txt"
fi
if [[ -e $target || -L $target ]]; then
  previous=$(mktemp -d "${TMPDIR:-/tmp}/scram-netlify-previous.XXXXXX")
  mv "$target" "$previous/$target"
fi
mv "$stage" "$target"
printf 'Built %s\n' "$target"
