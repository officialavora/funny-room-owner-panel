#!/usr/bin/env bash
# Cloudflare Pages build: sirf wahi files dist/ me jayengi jo abhi
# GitHub Pages (Jekyll, _config.yml) public karta hai.
# Repo root seedha publish karne se backend/, supabase/, docs/, reviews/,
# tests/ aur handoff files public ho jati - is liye ye script zaroori hai.
set -eu
cd "$(dirname "$0")/.."
rm -rf dist
mkdir -p dist
tar --wildcards \
  --exclude='./dist' \
  --exclude='./.git' \
  --exclude='./.github' \
  --exclude='./.*' \
  --exclude='./_*' \
  --exclude='./Gemfile' \
  --exclude='./Gemfile.lock' \
  --exclude='./node_modules' \
  --exclude='./vendor' \
  --exclude='./reviews' \
  --exclude='./tests' \
  --exclude='./scripts' \
  --exclude='./backend' \
  --exclude='./supabase' \
  --exclude='./migration-reference' \
  --exclude='./docs' \
  --exclude='./AGENTS.md' \
  --exclude='./WORK_HANDOFF.md' \
  --exclude='./CP156-PREVIEW-HANDOFF.md' \
  --exclude='./owner-private-recharge-held.mjs' \
  --exclude='./download/canonical-role-pay-fixture.json' \
  --exclude='*.test.js' \
  --exclude='*.test.mjs' \
  --exclude='*.test.cjs' \
  --exclude='*.source' \
  -cf - . | (cd dist && tar -xf -)
# Safety check: ye cheezein dist me kabhi nahi honi chahiye
for bad in backend supabase docs reviews tests scripts migration-reference AGENTS.md WORK_HANDOFF.md _config.yml owner-private-recharge-held.mjs; do
  if [ -e "dist/$bad" ]; then echo "ERROR: dist/$bad public ho raha hai, build roka gaya"; exit 1; fi
done
if [ ! -f dist/index.html ]; then echo "ERROR: dist/index.html nahi mila"; exit 1; fi
echo "Cloudflare Pages dist taiyar: $(find dist -type f | wc -l) files"
