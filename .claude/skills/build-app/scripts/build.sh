#!/usr/bin/env bash
# Build store-ready binaries of Water Tracker Hydration with EAS.
# Compatible with macOS bash 3.2 (no associative arrays, no ${var,,}).
#
# Usage:
#   build.sh preflight <ios|android|all> [--cloud] [--skip-checks] [--allow-dirty]
#   build.sh bump <patch|minor|major|X.Y.Z>
#   build.sh build <ios|android|all> [--cloud] [--profile NAME] [--skip-checks] [--allow-dirty]
#   build.sh last [ios|android]
#
# Default mode is LOCAL (`eas build --local`): the artifact (.aab/.apk/.ipa) lands in
# dist/release/<version>/. With --cloud the build runs on EAS servers and only the
# build id/URL is recorded. Either way a manifest dist/release/<platform>-latest.json
# is written; the release-to-stores skill reads it.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
cd "$ROOT"
RELEASE_DIR="$ROOT/dist/release"

# ---------- helpers ----------
c_red=$'\033[31m'; c_grn=$'\033[32m'; c_yel=$'\033[33m'; c_bld=$'\033[1m'; c_off=$'\033[0m'
info() { printf '%s==>%s %s\n' "$c_bld" "$c_off" "$*"; }
ok()   { printf '  %s✓%s %s\n' "$c_grn" "$c_off" "$*"; }
warn() { printf '  %s!%s %s\n' "$c_yel" "$c_off" "$*"; WARNINGS=$((WARNINGS+1)); }
fail() { printf '  %s✗%s %s\n' "$c_red" "$c_off" "$*"; ERRORS=$((ERRORS+1)); }
die()  { printf '%sError:%s %s\n' "$c_red" "$c_off" "$*" >&2; exit 1; }
ERRORS=0; WARNINGS=0

usage() { sed -n '2,15p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

eas() {
  if [ -n "${EAS_BIN:-}" ]; then $EAS_BIN "$@"
  elif command -v eas >/dev/null 2>&1; then command eas "$@"
  else npx --yes eas-cli@latest "$@"; fi
}

json_get() { # json_get <file> <js expression on `j`>
  node -e "const j=require(process.argv[1]); const v=($2); process.stdout.write(v===undefined||v===null?'':String(v))" "$1"
}

app_version()  { json_get "$ROOT/app.json" 'j.expo.version'; }
pkg_version()  { json_get "$ROOT/package.json" 'j.version'; }
lock_version() { json_get "$ROOT/package-lock.json" 'j.version'; }

platforms_of() {
  case "$1" in
    ios) echo ios ;; android) echo android ;; all) echo "android ios" ;;
    *) die "platform must be ios, android or all (got '$1')" ;;
  esac
}

# ---------- option parsing ----------
MODE=local; PROFILE=production; SKIP_CHECKS=0; ALLOW_DIRTY=0
parse_opts() {
  while [ $# -gt 0 ]; do
    case "$1" in
      --cloud) MODE=cloud ;;
      --local) MODE=local ;;
      --profile) shift; [ $# -gt 0 ] || die "--profile needs a value"; PROFILE="$1" ;;
      --profile=*) PROFILE="${1#*=}" ;;
      --skip-checks) SKIP_CHECKS=1 ;;
      --allow-dirty) ALLOW_DIRTY=1 ;;
      -h|--help) usage 0 ;;
      *) die "unknown option: $1" ;;
    esac
    shift
  done
}

# ---------- preflight ----------
preflight() {
  local plats="$1"
  info "Preflight ($plats, mode=$MODE, profile=$PROFILE)"

  command -v node >/dev/null 2>&1 && ok "node $(node -v)" || fail "node not found"
  [ -d node_modules ] && ok "node_modules present" || fail "node_modules missing: run 'npm ci'"

  node -e "const p=require('./eas.json').build||{}; process.exit(p[process.argv[1]]?0:1)" "$PROFILE" \
    && ok "eas.json build profile '$PROFILE' exists" || fail "eas.json has no build profile '$PROFILE'"

  local av pv lv
  av="$(app_version)"; pv="$(pkg_version)"; lv="$(lock_version)"
  if [ "$av" = "$pv" ] && [ "$pv" = "$lv" ]; then ok "version $av (app.json = package.json = package-lock.json)"
  else fail "version mismatch: app.json=$av package.json=$pv package-lock.json=$lv (use: build.sh bump $av)"; fi

  if git rev-parse --git-dir >/dev/null 2>&1; then
    ok "git branch $(git rev-parse --abbrev-ref HEAD) @ $(git rev-parse --short HEAD)"
    if [ -n "$(git status --porcelain)" ]; then
      if [ "$ALLOW_DIRTY" = 1 ]; then warn "working tree has uncommitted changes (--allow-dirty)"
      else fail "working tree has uncommitted changes (commit them or pass --allow-dirty)"; fi
    else ok "working tree clean"; fi
  fi

  if [ -n "${EXPO_TOKEN:-}" ]; then ok "EXPO_TOKEN set"
  elif who="$(eas whoami 2>/dev/null | head -1)" && [ -n "$who" ] && ! echo "$who" | grep -qi "not logged"; then ok "EAS account: $who"
  else fail "not logged in to EAS: run 'npx eas-cli login' or set EXPO_TOKEN"; fi

  local p
  for p in $plats; do
    if [ "$p" = ios ]; then
      if [ -n "${APPLE_TEAM_ID:-}" ]; then ok "APPLE_TEAM_ID set (widget extension signing)"
      elif [ "$MODE" = local ]; then fail "APPLE_TEAM_ID not set: the iOS widget would keep devTeamId=YOUR_APPLE_TEAM_ID (export APPLE_TEAM_ID=XXXXXXXXXX)"
      else warn "APPLE_TEAM_ID not set locally: make sure it exists as an EAS environment variable for '$PROFILE'"; fi
      if [ "$MODE" = local ]; then
        [ "$(uname -s)" = Darwin ] && ok "macOS host" || fail "local iOS builds need macOS (use --cloud)"
        command -v xcodebuild >/dev/null 2>&1 && ok "$(xcodebuild -version 2>/dev/null | head -1)" || fail "Xcode (xcodebuild) not found"
        command -v pod >/dev/null 2>&1 && ok "CocoaPods $(pod --version 2>/dev/null)" || fail "CocoaPods (pod) not found"
        command -v fastlane >/dev/null 2>&1 && ok "fastlane found" || fail "fastlane not found (brew install fastlane)"
      fi
    else
      if [ "$MODE" = local ]; then
        local sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
        [ -n "$sdk" ] && [ -d "$sdk" ] && ok "Android SDK at $sdk" || fail "Android SDK not found (set ANDROID_HOME)"
        command -v java >/dev/null 2>&1 && ok "$(java -version 2>&1 | grep -i version | head -1)" || fail "java (JDK 17+) not found"
      fi
    fi
  done

  if [ "$SKIP_CHECKS" = 1 ]; then warn "lint and tests skipped (--skip-checks)"
  else
    info "Lint"; if npm run -s lint; then ok "lint passed"; else fail "lint failed"; fi
    info "Tests"; if npm test -- --ci --silent; then ok "tests passed"; else fail "tests failed"; fi
  fi

  echo
  if [ "$ERRORS" -gt 0 ]; then printf '%sPreflight failed: %d error(s), %d warning(s).%s\n' "$c_red" "$ERRORS" "$WARNINGS" "$c_off"; return 1; fi
  printf '%sPreflight OK%s (%d warning(s)).\n' "$c_grn" "$c_off" "$WARNINGS"
}

# ---------- bump ----------
bump() {
  local what="${1:-}"; [ -n "$what" ] || die "bump needs patch|minor|major|X.Y.Z"
  local old; old="$(pkg_version)"
  npm version "$what" --no-git-tag-version --allow-same-version >/dev/null
  local new; new="$(pkg_version)"
  node -e "
    const fs=require('fs'); const f='app.json'; const j=JSON.parse(fs.readFileSync(f,'utf8'));
    j.expo.version=process.argv[1]; fs.writeFileSync(f, JSON.stringify(j,null,2)+'\n');" "$new"
  info "Version $old -> $new (app.json, package.json, package-lock.json)"
  echo "Build numbers (iOS buildNumber / Android versionCode) are managed by EAS (appVersionSource=remote, autoIncrement)."
  echo "Suggested commit: git commit -am \"chore: bump version to $new\""
}

# ---------- build ----------
write_manifest() { # platform mode version artifact build_id build_url
  mkdir -p "$RELEASE_DIR"
  node -e '
    const [platform,mode,profile,version,artifact,buildId,buildUrl,sha]=process.argv.slice(1);
    const m={platform,mode,profile,version,artifact:artifact||null,buildId:buildId||null,buildUrl:buildUrl||null,gitSha:sha,builtAt:new Date().toISOString()};
    require("fs").writeFileSync(process.argv[9], JSON.stringify(m,null,2)+"\n");' \
    "$1" "$2" "$PROFILE" "$3" "$4" "$5" "$6" "$(git rev-parse --short HEAD 2>/dev/null || echo unknown)" "$RELEASE_DIR/$1-latest.json"
  ok "manifest: dist/release/$1-latest.json"
}

artifact_ext() { # platform
  if [ "$1" = ios ]; then echo ipa; return; fi
  local bt
  bt="$(node -e "const b=(require(process.argv[1]).build||{})[process.argv[2]]||{}; process.stdout.write((b.android&&b.android.buildType)||'')" "$ROOT/eas.json" "$PROFILE" 2>/dev/null || true)"
  [ "$bt" = apk ] && echo apk || echo aab
}

build_one() {
  local p="$1" version; version="$(app_version)"
  local out_dir="$RELEASE_DIR/$version"; mkdir -p "$out_dir"
  local stamp; stamp="$(date +%Y%m%d-%H%M%S)"
  local log="$out_dir/build-$p-$stamp.log"
  if [ "$MODE" = local ]; then
    local ext; ext="$(artifact_ext "$p")"
    local artifact="$out_dir/water-tracker-$version-$p-$PROFILE-$stamp.$ext"
    info "Local EAS build: $p ($PROFILE) -> ${artifact#$ROOT/}"
    info "Log: ${log#$ROOT/}"
    if ! eas build --platform "$p" --profile "$PROFILE" --local --non-interactive --output "$artifact" 2>&1 | tee "$log"; then
      die "$p build failed, see ${log#$ROOT/}"
    fi
    [ -f "$artifact" ] || die "build finished but artifact not found: $artifact"
    ok "artifact: ${artifact#$ROOT/} ($(du -h "$artifact" | cut -f1))"
    write_manifest "$p" local "$version" "$artifact" "" ""
  else
    local json="$out_dir/build-$p-$stamp.json"
    info "Cloud EAS build: $p ($PROFILE), waiting for it to finish"
    eas build --platform "$p" --profile "$PROFILE" --non-interactive --wait --json > "$json" 2> >(tee "$log" >&2) \
      || die "$p cloud build failed, see ${log#$ROOT/}"
    local id url
    id="$(json_get "$json" 'j[0]&&j[0].id')"; url="$(json_get "$json" 'j[0]&&j[0].artifacts&&j[0].artifacts.buildUrl')"
    [ -n "$id" ] || die "could not read build id from ${json#$ROOT/}"
    ok "EAS build id: $id"; [ -n "$url" ] && ok "artifact URL: $url"
    write_manifest "$p" cloud "$version" "" "$id" "$url"
  fi
}

build() {
  local plats="$1"
  preflight "$plats" || die "fix the preflight errors above first"
  local p; for p in $plats; do build_one "$p"; done
  info "Done. Next step: release-to-stores skill (submit.sh)."
}

last() {
  local plats="${1:-all}" p f
  for p in $(platforms_of "$plats"); do
    f="$RELEASE_DIR/$p-latest.json"
    if [ -f "$f" ]; then echo "--- $p"; cat "$f"; else echo "--- $p: no build recorded"; fi
  done
}

# ---------- main ----------
cmd="${1:-}"; [ -n "$cmd" ] || usage 1; shift
case "$cmd" in
  preflight) [ $# -ge 1 ] || usage 1; plat="$1"; shift; parse_opts "$@"; preflight "$(platforms_of "$plat")" ;;
  bump)      bump "${1:-}" ;;
  build)     [ $# -ge 1 ] || usage 1; plat="$1"; shift; parse_opts "$@"; build "$(platforms_of "$plat")" ;;
  last)      last "${1:-all}" ;;
  -h|--help|help) usage 0 ;;
  *) die "unknown command: $cmd" ;;
esac
