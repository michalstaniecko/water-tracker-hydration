# CLAUDE.md

Water Tracker Hydration: an Expo / React Native (TypeScript) app for logging daily water intake, with goals, streaks, achievements, reminders and native home-screen widgets. Domain vocabulary lives in `CONTEXT.md`; decisions in `docs/adr/`.

## Repository and Git workflow

- Remote: `github.com/michalstaniecko/water-tracker-hydration` (GitHub Issues + `gh` CLI, see `docs/agents/issue-tracker.md`).
- `development` is the integration branch; `master` holds releases. Branch off `development` and target it with every PR (`gh pr create --base development`). Never push to `master` directly.
- Branch names: `feature/issue-<N>-<slug>`, `fix/issue-<N>-<slug>`, `chore/<slug>`, `docs/<slug>` (kebab-case, no issue → no number).
- Commits: Conventional Commits, enforced by the `commit-msg` hook: `<type>(<scope>): <imperative summary> (#N)`, max 72 chars. Types: `feat fix refactor perf test docs style chore build ci revert`.
- PRs: title in the same format as a commit; body says what and why, and `Closes #N`.
- Do not bump the version on feature branches; `chore: bump version to X.Y.Z` is a release step.

## Commands

```bash
npm run check        # everything CI runs: format:check, lint, typecheck, test
npm run format       # Prettier --write (formatting is never a lint concern)
npm run lint         # ESLint, zero warnings allowed; lint:fix autofixes
npm run typecheck    # tsc --noEmit
npm test -- utils/__tests__/validation.test.ts   # a single test file
```

Run `npm run check` before declaring work done. Hooks: `pre-commit` formats and lints staged files, `pre-push` runs typecheck + tests, and a Claude Code hook lints each file you edit. Never bypass them (`--no-verify`) and never silence a rule without an `eslint-disable-next-line <rule>` and a comment saying why.

## Code must document itself

- Model the domain in types: a named `type` for every data shape, string-literal unions or enums for closed sets, `Record<Union, …>` lookup maps instead of `if`/ternary chains. `switch` over a union must be exhaustive.
- No `any`, no non-null `!` in app code: use `unknown` + type guards and handle `undefined` from index access.
- Exported functions in `utils/`, `stores/`, `services/`, `hooks/` declare their return types; hooks returning objects export a `Use<Name>Result` type.
- Names use the `CONTEXT.md` vocabulary (Daily Intake, Daily Goal, Drink, Streak…). Magic numbers become named constants in `constants/`.
- One responsibility per module; pure logic goes to `utils/` (unit-tested), side effects to `services/`. Comments explain *why*, never *what*.
- Imports use the `@/` alias, never relative paths. Every promise is awaited or explicitly `void`-ed.

## Architecture in one screen

- `app/`: expo-router screens. `app/_layout.tsx` initialises every store.
- `stores/`: Zustand + AsyncStorage. Each store exposes `fetchOrInitData()`, validates on load and persists on every update; `stores/water.ts` is the reference.
- `services/`: Firebase, notifications, consent/AdMob, widgets. `widgets/{ios,android}` + `modules/hydration-widget` are the native widgets (data bridge: `utils/sharedData.ts`).
- `components/ui/`: primitives; styling only via NativeWind classes and the `tailwind.config.js` palette.
- `i18n/<lang>/*.json`: every user-facing string goes through i18next and must be added to all 12 languages.
- Tests: Jest (`jest-expo`), unit tests in `__tests__/` next to the source, store and integration tests in the root `__tests__/`. `utils/validation.ts` and `utils/numbers.ts` stay at 100% coverage.

## Known debt

- Import cycle `stores/{water,setup,statistics}` ↔ `services/widgetService` is suppressed in place; fix it by having the widget service subscribe to stores instead of stores calling it.

## Agent docs

Triage labels: `docs/agents/triage-labels.md`. Domain docs: `docs/agents/domain.md`. Project skills: `.claude/skills/` (`work-on-issue`, `admob`, `android-widget`, `swift-widgetkit`).
