#!/usr/bin/env bash
# Proves each /midterm-markets gate goes red, then green again (STORYBOARD, Gates; B2 and B3 ask for it).
#
#   bash scripts/midterm-gate-proof.sh            # all four proofs; ~5 minutes (two production builds)
#
# Every file it breaks is restored from git before it exits, whatever happens.
set -u
cd "$(dirname "$0")/.."
LOG=$(mktemp -d)/gate-proof.log
REAL=public/data/midterm-markets.json
restore() {
  git checkout -q -- "$REAL" content/midterm-markets.tsx app/globals.css 2>/dev/null
}
trap restore EXIT

say() { printf '%s\n' "$*" | tee -a "$LOG"; }
expect_fail() { # name, command…
  local name=$1; shift
  if "$@" >>"$LOG" 2>&1; then say "FAILED TO GO RED: $name"; return 1; else say "red as it must be: $name"; fi
}
expect_pass() {
  local name=$1; shift
  if "$@" >>"$LOG" 2>&1; then say "green: $name"; else say "NOT GREEN: $name"; return 1; fi
}

say "== Gate 1: the synthetic fixture in the production path fails the build"
cp tests/fixtures/midterm-markets/bundle.json "$REAL"
expect_fail "next build with the fixture as public/data/midterm-markets.json" npx next build
grep -o "says meta.synthetic: true. A synthetic bundle can never ship." "$LOG" | head -1 | sed 's/^/  build said: /' | tee -a "$LOG"
restore

say "== Gate 1: asking for the fixture on a Vercel build fails it"
expect_fail "VERCEL=1 MM_FIXTURE=1 next build" env VERCEL=1 MM_FIXTURE=1 npx next build
grep -o "midterm-markets: the synthetic fixture was asked for on a Vercel build[^.]*\." "$LOG" | head -1 | sed 's/^/  build said: /' | tee -a "$LOG"

say "== Gate 2: a hard-coded percentage in the copy fails the copy test"
printf '\nexport const PROOF = <p>The favourite won 95%% of races.</p>\n' >> content/midterm-markets.tsx
expect_fail "vitest midterm-gates with a literal percentage" npx vitest run tests/midterm-gates.test.ts -t "Gate 2"
restore

say "== Gate 4: a red hue in the page's tokens fails the palette test"
sed -i '' "s/--color-market: #008573;/--color-market: #c8102e;/" app/globals.css
expect_fail "vitest midterm-gates with a red data hue" npx vitest run tests/midterm-gates.test.ts -t "Gate 4"
restore

say "== Green again, on the real bundle"
expect_pass "vitest: gates and parity" npx vitest run tests/midterm-gates.test.ts tests/midterm-parity.test.ts
expect_pass "next build on the real bundle" npx next build
say "log: $LOG"
