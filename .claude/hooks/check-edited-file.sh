#!/usr/bin/env bash
# PostToolUse hook (Edit/Write/MultiEdit): formats the edited file with Prettier and
# lints it with ESLint. Lint errors are reported back to Claude (exit 2) so they are
# fixed immediately instead of surfacing later in CI.
set -uo pipefail

file_path=$(node -e '
  let input = "";
  process.stdin.on("data", (chunk) => (input += chunk));
  process.stdin.on("end", () => {
    try {
      const { tool_input: toolInput = {} } = JSON.parse(input);
      process.stdout.write(toolInput.file_path ?? "");
    } catch {
      process.stdout.write("");
    }
  });
')

case "$file_path" in
  *.ts | *.tsx | *.js | *.json | *.css | *.yml | *.yaml) ;;
  *) exit 0 ;;
esac
[ -f "$file_path" ] || exit 0

cd "$CLAUDE_PROJECT_DIR" || exit 0

npx --no-install prettier --write --ignore-unknown --log-level warn "$file_path" >/dev/null 2>&1

case "$file_path" in
  *.ts | *.tsx | *.js)
    if ! lint_output=$(npx --no-install eslint --max-warnings 0 --no-warn-ignored "$file_path" 2>&1); then
      echo "ESLint errors in $file_path — fix them before continuing:" >&2
      echo "$lint_output" >&2
      exit 2
    fi
    ;;
esac
exit 0
