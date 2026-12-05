#!/bin/sh
# Packs both packages, scaffolds a site outside the repo, installs from the tarballs, typechecks and builds it.
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d)
echo "smoke dir: $T"

(cd "$ROOT" && npm pack --pack-destination "$T" >/dev/null)
(cd "$ROOT/create" && npm pack --pack-destination "$T" >/dev/null)

# run the packed CLI, not the working copy
mkdir "$T/cli" && tar -xzf "$T"/create-knit-and-stitches-*.tgz -C "$T/cli"
node "$T/cli/package/dist/index.js" "$T/site" --no-install

cd "$T/site"
npm install "$T"/knit-and-stitches-*.tgz
npm install
npx tsc
npx vite build

grep -q 'x-data' dist/index.html
grep -q 'shop' dist/index.html
if grep -q '<x-' dist/index.html; then echo "unexpanded components in dist/index.html"; exit 1; fi
test -f .gitignore
echo "smoke ok"
