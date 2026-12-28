---
name: release-to-stores
description: Upload built binaries of this app to Google Play (Play Console) and App Store Connect / TestFlight with EAS Submit, using the bundled CLI script (credentials check, upload plan, guarded submit). Use when the user asks to publish or upload a build, "wrzuć do sklepu", "wyślij do Google Play / App Store / TestFlight", or release after the build-app skill finished.
argument-hint: [ios|android|all] [--path FILE | --id BUILD_ID | --latest] [--profile NAME]
allowed-tools: Bash(.claude/skills/release-to-stores/scripts/submit.sh *) Bash(.claude/skills/build-app/scripts/build.sh last*) Read Grep Glob
---

# Release to Google Play and App Store

Uploads go through one script, from the repo root:

```
.claude/skills/release-to-stores/scripts/submit.sh <check|plan|submit> <ios|android|all> [options]
```

Never call `eas submit` directly.

## Commands

| Command | What it does |
| --- | --- |
| `submit.sh check <platform>` | Verifies EAS login and submit credentials/config in `eas.json`. |
| `submit.sh plan <platform> [source]` | Shows exactly what would be uploaded and where. Uploads nothing. |
| `submit.sh submit <platform> [source] --yes` | Check + plan + `eas submit --non-interactive`. Without `--yes` it stops after the plan. |

Source of the binary: by default the manifest `dist/release/<platform>-latest.json` from the **build-app** skill (local `.aab`/`.ipa` or EAS build id). Override with `--path FILE`, `--id EAS_BUILD_ID` or `--latest` (newest EAS cloud build). `--profile NAME` picks the `submit` profile in `eas.json` (default `production`; `internal` uploads to the Play internal testing track).

## Uploading is outward-facing: confirm first

A store upload cannot be taken back (a Play versionCode or an iOS build number can never be reused). So:

1. Run `submit.sh plan <platform>` and show the user the plan: version, binary, build date + git sha, destination (track/releaseStatus or TestFlight).
2. Ask for an explicit yes **for this plan**. Only then run `submit.sh submit <platform> --yes`. A yes for Android does not cover iOS, and a yes for an earlier plan does not cover a new build.
3. If the binary's version or git sha does not match what the user expects (e.g. manifest is from an older build), stop and say so.

## Where builds land

- **Android** (`submit.production.android` in `eas.json`): current config `releaseStatus: "draft"` with the default track `internal`. A draft must be rolled out by hand in Play Console. To go elsewhere, change `track` (`internal|alpha|beta|production`) / `releaseStatus` (`draft|completed|inProgress|halted`, `rollout` 0–1 with `inProgress`) in `eas.json` after asking the user, never silently.
- **iOS**: always App Store Connect. The build is processed for TestFlight (10–30 min); submitting for App Review and releasing is done by the user in App Store Connect (store texts: `docs/APP_STORE_TEXTS.md`).
- Play only accepts `.aab` (the script warns on `.apk`). The very first upload of an Android app must be done manually in Play Console (Google API limitation); after that, EAS Submit can upload.

## One-time credentials setup (if `check` fails)

Secrets never go into the repo (`*.p8`, `*.jks`, `*.p12`, service-account JSONs are gitignored). Two options per platform:

- **Stored on EAS (recommended):** `npx eas-cli credentials` → Android: upload the Google service account JSON for submissions; iOS: App Store Connect API key. Then only `ascAppId` is needed in eas.json.
- **Local files via env vars:** in `eas.json` → `submit.production.android.serviceAccountKeyPath: "$GOOGLE_SERVICE_ACCOUNT_KEY_PATH"`; iOS `ascApiKeyPath: "$ASC_API_KEY_PATH"`, `ascApiKeyId: "$ASC_API_KEY_ID"`, `ascApiKeyIssuerId: "$ASC_API_KEY_ISSUER_ID"`, and the user exports those variables.

`submit.production.ios.ascAppId` (numeric Apple ID of the app, App Store Connect → App Information) is required for non-interactive iOS submits. If it is missing, ask the user for it and add it to `eas.json`; do not guess it. If credentials are missing, explain the steps above and let the user run the interactive `eas credentials` themselves; never ask for passwords, keys or tokens in chat.

## After a submit

Report per platform: submitted or failed, the EAS submission URL from the log (`dist/release/submit-<platform>-*.log`), and the user's next manual step (Play Console: review and roll out the draft; App Store Connect: wait for processing, add to TestFlight / submit for review). On failure, read the log end and diagnose (common: version code already used → rebuild; missing compliance/consent in Play Console; expired ASC API key).
