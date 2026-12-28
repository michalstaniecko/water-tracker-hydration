#!/usr/bin/env bash
# Upload built binaries of Water Tracker Hydration to Google Play and App Store Connect
# with `eas submit`. Compatible with macOS bash 3.2.
#
# Usage:
#   submit.sh check  <ios|android|all> [--profile NAME]
#   submit.sh plan   <ios|android|all> [--profile NAME] [--path FILE | --id BUILD_ID | --latest]
#   submit.sh submit <ios|android|all> [--profile NAME] [--path FILE | --id BUILD_ID | --latest] --yes
#
# Source of the binary (first match wins):
#   --path FILE    a local .aab/.apk (android) or .ipa (ios)
#   --id ID        an EAS build id
#   --latest       the newest finished EAS cloud build for the platform
#   (none)         dist/release/<platform>-latest.json written by the build-app skill
#
# `submit` uploads only with --yes; without it, it prints the plan and stops.
# Where the upload lands is set by the submit profile in eas.json:
#   android: track (internal|alpha|beta|production) + releaseStatus (draft|completed|...)
#   ios:     always App Store Connect / TestFlight; release to the App Store is done in ASC.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
cd "$ROOT"
RELEASE_DIR="$ROOT/dist/release"

c_red=$'\033[31m'; c_grn=$'\033[32m'; c_yel=$'\033[33m'; c_bld=$'\033[1m'; c_off=$'\033[0m'
info() { printf '%s==>%s %s\n' "$c_bld" "$c_off" "$*"; }
ok()   { printf '  %s✓%s %s\n' "$c_grn" "$c_off" "$*"; }
warn() { printf '  %s!%s %s\n' "$c_yel" "$c_off" "$*"; }
fail() { printf '  %s✗%s %s\n' "$c_red" "$c_off" "$*"; ERRORS=$((ERRORS+1)); }
die()  { printf '%sError:%s %s\n' "$c_red" "$c_off" "$*" >&2; exit 1; }
ERRORS=0

usage() { sed -n '2,21p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

eas() {
  if [ -n "${EAS_BIN:-}" ]; then $EAS_BIN "$@"
  elif command -v eas >/dev/null 2>&1; then command eas "$@"
  else npx --yes eas-cli@latest "$@"; fi
}

# submit_field <platform> <field>: value from eas.json submit.<profile>.<platform>, following "extends"
submit_field() {
  node -e '
    const [prof,plat,field]=process.argv.slice(1);
    const s=require("./eas.json").submit||{};
    let p=s[prof], v, depth=0;
    while(p && depth<6){ if(p[plat] && p[plat][field]!==undefined){v=p[plat][field];break;} p=p.extends?s[p.extends]:null; depth++; }
    process.stdout.write(v===undefined?"":String(v));' "$PROFILE" "$1" "$2"
}
expand() { # expand $VARS the way eas.json allows
  node -e 'process.stdout.write(process.argv[1].replace(/\$\{?([A-Z0-9_]+)\}?/g,(m,k)=>process.env[k]||""))' "$1"
}

platforms_of() {
  case "$1" in ios) echo ios ;; android) echo android ;; all) echo "android ios" ;;
    *) die "platform must be ios, android or all (got '$1')" ;; esac
}

PROFILE=production; SRC_PATH=""; SRC_ID=""; SRC_LATEST=0; YES=0
parse_opts() {
  while [ $# -gt 0 ]; do
    case "$1" in
      --profile) shift; PROFILE="${1:?--profile needs a value}" ;;
      --profile=*) PROFILE="${1#*=}" ;;
      --path) shift; SRC_PATH="${1:?--path needs a file}" ;;
      --id) shift; SRC_ID="${1:?--id needs a build id}" ;;
      --latest) SRC_LATEST=1 ;;
      --yes|-y) YES=1 ;;
      -h|--help) usage 0 ;;
      *) die "unknown option: $1" ;;
    esac; shift
  done
  local n=0; [ -n "$SRC_PATH" ] && n=$((n+1)); [ -n "$SRC_ID" ] && n=$((n+1)); [ "$SRC_LATEST" = 1 ] && n=$((n+1))
  [ "$n" -le 1 ] || die "use only one of --path, --id, --latest"
}

# ---------- credentials check ----------
check_one() {
  local p="$1"
  info "Credentials check: $p (submit profile '$PROFILE')"
  node -e "process.exit((require('./eas.json').submit||{})[process.argv[1]]?0:1)" "$PROFILE" \
    && ok "eas.json submit profile '$PROFILE' exists" || fail "eas.json has no submit profile '$PROFILE'"
  if [ "$p" = android ]; then
    local key; key="$(submit_field android serviceAccountKeyPath)"
    if [ -n "$key" ]; then
      local f; f="$(expand "$key")"
      [ -n "$f" ] && [ -f "$f" ] && ok "Google service account key: $f" || fail "serviceAccountKeyPath '$key' -> '$f' not found"
    elif [ -n "${GOOGLE_SERVICE_ACCOUNT_KEY_PATH:-}" ]; then
      warn "GOOGLE_SERVICE_ACCOUNT_KEY_PATH is set but eas.json does not reference it; EAS will use the key stored on Expo servers"
    else
      warn "no serviceAccountKeyPath: EAS will use the Google service account key stored on Expo servers (eas credentials -p android)"
    fi
    local track status
    track="$(submit_field android track)"; status="$(submit_field android releaseStatus)"
    ok "track: ${track:-internal (EAS default)}"
    ok "releaseStatus: ${status:-completed (EAS default)}"
    if [ "$status" = inProgress ]; then ok "rollout: $(submit_field android rollout)"; fi
  else
    local asc; asc="$(submit_field ios ascAppId)"
    [ -n "$asc" ] && ok "ascAppId: $asc" || fail "eas.json submit.$PROFILE.ios.ascAppId missing (App Store Connect > App Information > Apple ID); required for --non-interactive"
    local kp ki kis; kp="$(submit_field ios ascApiKeyPath)"; ki="$(submit_field ios ascApiKeyId)"; kis="$(submit_field ios ascApiKeyIssuerId)"
    if [ -n "$kp" ]; then
      local f; f="$(expand "$kp")"
      [ -n "$f" ] && [ -f "$f" ] && ok "ASC API key file: $f" || fail "ascApiKeyPath '$kp' -> '$f' not found"
      [ -n "$(expand "$ki")" ] && ok "ascApiKeyId set" || fail "ascApiKeyId empty"
      [ -n "$(expand "$kis")" ] && ok "ascApiKeyIssuerId set" || warn "ascApiKeyIssuerId empty (fine only for an individual key)"
    else
      warn "no ascApiKeyPath: EAS will use the App Store Connect API key stored on Expo servers (eas credentials -p ios)"
    fi
  fi
  if [ -n "${EXPO_TOKEN:-}" ]; then ok "EXPO_TOKEN set"
  elif who="$(eas whoami 2>/dev/null | head -1)" && [ -n "$who" ] && ! echo "$who" | grep -qi "not logged"; then ok "EAS account: $who"
  else fail "not logged in to EAS: run 'npx eas-cli login' or set EXPO_TOKEN"; fi
}

# ---------- resolve the binary ----------
# sets SRC_KIND (path|id|latest) and SRC_VALUE for platform $1
resolve_source() {
  local p="$1"
  if [ -n "$SRC_PATH" ]; then SRC_KIND=path; SRC_VALUE="$SRC_PATH"
  elif [ -n "$SRC_ID" ]; then SRC_KIND=id; SRC_VALUE="$SRC_ID"
  elif [ "$SRC_LATEST" = 1 ]; then SRC_KIND=latest; SRC_VALUE=""
  else
    local m="$RELEASE_DIR/$p-latest.json"
    [ -f "$m" ] || die "no --path/--id/--latest and no build manifest $m (run the build-app skill first)"
    local a id
    a="$(node -e 'const m=require(process.argv[1]);process.stdout.write(m.artifact||"")' "$m")"
    id="$(node -e 'const m=require(process.argv[1]);process.stdout.write(m.buildId||"")' "$m")"
    if [ -n "$a" ]; then SRC_KIND=path; SRC_VALUE="$a"
    elif [ -n "$id" ]; then SRC_KIND=id; SRC_VALUE="$id"
    else die "manifest $m has neither artifact nor buildId"; fi
    SRC_MANIFEST="$m"
  fi
  if [ "$SRC_KIND" = path ]; then
    [ -f "$SRC_VALUE" ] || die "artifact not found: $SRC_VALUE"
    case "$p:$SRC_VALUE" in
      ios:*.ipa|android:*.aab|android:*.apk) ;;
      *) die "$SRC_VALUE is not a valid $p binary (.ipa for ios, .aab/.apk for android)" ;;
    esac
    case "$SRC_VALUE" in *.apk) warn "Google Play requires .aab for new releases; an .apk upload will likely be rejected" ;; esac
  fi
}

plan_one() {
  local p="$1"; SRC_MANIFEST=""
  resolve_source "$p"
  info "Plan: $p"
  echo "  app version:   $(node -e 'process.stdout.write(require("./app.json").expo.version)')"
  echo "  submit profile: $PROFILE"
  case "$SRC_KIND" in
    path)   echo "  binary:        $SRC_VALUE ($(du -h "$SRC_VALUE" | cut -f1))" ;;
    id)     echo "  binary:        EAS build $SRC_VALUE" ;;
    latest) echo "  binary:        newest finished EAS cloud build" ;;
  esac
  [ -n "${SRC_MANIFEST:-}" ] && echo "  from manifest: ${SRC_MANIFEST#$ROOT/} (built $(node -e 'const m=require(process.argv[1]);process.stdout.write(m.builtAt+" @ "+m.gitSha)' "$SRC_MANIFEST"))"
  if [ "$p" = android ]; then
    local t r; t="$(submit_field android track)"; r="$(submit_field android releaseStatus)"
    echo "  destination:   Google Play, track=${t:-internal}, releaseStatus=${r:-completed}"
  else
    echo "  destination:   App Store Connect (TestFlight processing), ascAppId=$(submit_field ios ascAppId)"
  fi
}

submit_one() {
  local p="$1"
  plan_one "$p"
  if [ "$YES" != 1 ]; then warn "not uploading: re-run with --yes after the release is approved"; return 0; fi
  mkdir -p "$RELEASE_DIR"
  local log="$RELEASE_DIR/submit-$p-$(date +%Y%m%d-%H%M%S).log"
  local args="--platform $p --profile $PROFILE --non-interactive --wait"
  info "Uploading $p (log: ${log#$ROOT/})"
  set +e
  case "$SRC_KIND" in
    path)   eas submit $args --path "$SRC_VALUE" 2>&1 | tee "$log" ;;
    id)     eas submit $args --id "$SRC_VALUE" 2>&1 | tee "$log" ;;
    latest) eas submit $args --latest 2>&1 | tee "$log" ;;
  esac
  local rc="${PIPESTATUS[0]}"; set -e
  [ "$rc" -eq 0 ] || die "$p submission failed (exit $rc), see ${log#$ROOT/}"
  ok "$p submitted"
}

cmd="${1:-}"; [ -n "$cmd" ] || usage 1; shift
[ $# -ge 1 ] || usage 1
plat="$1"; shift; parse_opts "$@"
case "$cmd" in
  check)
    for p in $(platforms_of "$plat"); do check_one "$p"; done
    [ "$ERRORS" -eq 0 ] && printf '%sCredentials check OK%s\n' "$c_grn" "$c_off" || { printf '%sCredentials check failed (%d)%s\n' "$c_red" "$ERRORS" "$c_off"; exit 1; } ;;
  plan)   for p in $(platforms_of "$plat"); do plan_one "$p"; done ;;
  submit)
    for p in $(platforms_of "$plat"); do check_one "$p"; done
    [ "$ERRORS" -eq 0 ] || die "fix the credential errors above first"
    for p in $(platforms_of "$plat"); do submit_one "$p"; done ;;
  *) die "unknown command: $cmd" ;;
esac
