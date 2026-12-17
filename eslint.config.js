// https://docs.expo.dev/guides/using-eslint/
//
// Policy: every rule is an error and `npm run lint` runs with `--max-warnings 0`,
// so a passing lint is a hard signal (for humans and AI agents alike).
// Formatting is Prettier's job (`npm run format`), not ESLint's.
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const prettierConfig = require("eslint-config-prettier/flat");
const tseslint = require("typescript-eslint");
const globals = require("globals");

const TS_FILES = ["**/*.{ts,tsx}"];
const TEST_FILES = [
  "**/__tests__/**/*.{ts,tsx,js}",
  "**/*.{test,spec}.{ts,tsx,js}",
  "jest.setup.js",
];
const TS_TEST_FILES = [
  "**/__tests__/**/*.{ts,tsx}",
  "**/*.{test,spec}.{ts,tsx}",
];
// Non-UI modules whose exported functions form the app's internal API.
const MODULE_API_FILES = [
  "utils/**/*.ts",
  "stores/**/*.ts",
  "services/**/*.ts",
  "hooks/**/*.ts",
];

module.exports = defineConfig([
  {
    // Generated output and native projects.
    ignores: [
      "dist/*",
      ".expo/*",
      "coverage/*",
      "ios/*",
      "android/*",
      "modules/**/build/*",
    ],
  },
  expoConfig,
  // Turns off stylistic rules that would fight Prettier; rules below may re-enable
  // the ones that are compatible with it (e.g. `curly: all`).
  prettierConfig,
  {
    files: TS_FILES,
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      // Types are the documentation: no escape hatches.
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-empty-object-type": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "typeLike", format: ["PascalCase"] },
      ],
      // Async correctness: every promise is awaited, returned or explicitly `void`-ed.
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      // A `switch` over a union must handle every member.
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        { considerDefaultExhaustiveForUnions: true },
      ],
    },
  },
  {
    files: MODULE_API_FILES,
    ignores: TEST_FILES,
    rules: {
      // Exported functions of non-UI modules declare their return types.
      "@typescript-eslint/explicit-module-boundary-types": "error",
    },
  },
  {
    rules: {
      eqeqeq: ["error", "always", { null: "ignore" }],
      curly: ["error", "all"],
      "prefer-const": "error",
      "no-nested-ternary": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      "react-hooks/exhaustive-deps": "error",
      "import/no-cycle": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["./*", "../*"],
              message:
                'Import from the project root with the "@/..." alias instead of a relative path.',
            },
          ],
        },
      ],
      // `ErrorBoundary` is deliberately exported both ways.
      "import/no-named-as-default": "off",
      // Flags the canonical `i18n.use(...)` i18next setup.
      "import/no-named-as-default-member": "off",
    },
  },
  {
    // The logging layer is the only place allowed to write to the console;
    // everything else goes through `utils/errorLogging.ts`.
    files: [
      "utils/errorLogging.ts",
      "utils/analytics.ts",
      "services/crashlytics.ts",
      "services/firebaseAnalytics.ts",
    ],
    rules: { "no-console": "off" },
  },
  {
    files: TEST_FILES,
    rules: { "no-console": "off" },
  },
  {
    // Local Expo modules are self-contained packages with their own internals.
    files: ["modules/**"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    files: TS_TEST_FILES,
    rules: {
      // Tests may load modules lazily after `jest.mock` / `jest.isolateModules`,
      // typed as `typeof import("...")`, and assert on values known to exist.
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "inline-type-imports", disallowTypeAnnotations: false },
      ],
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    // Plain-JS tooling that runs in Node: config files and Expo config plugins.
    files: [
      "*.config.js",
      "jest.setup.js",
      "plugins/**/*.js",
      "scripts/**/*.js",
    ],
    languageOptions: { globals: globals.node },
    rules: { "no-console": "off" },
  },
  {
    files: TEST_FILES,
    languageOptions: { globals: globals.jest },
  },
]);
