const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "../..");
const PATCH = "patches/@bittingz+expo-widgets+3.0.2.patch";
const TARGET =
  "node_modules/@bittingz/expo-widgets/ios/ExpoWidgetsModule.swift";

/** Content of `file` after the patch: one hunk covers all but the closing brace. */
const patchedContent = (patch, file) => {
  const section = patch
    .split(/^diff --git /m)
    .find((part) => part.startsWith(`a/${file} `));
  return section
    .slice(section.indexOf("\n@@"))
    .split("\n")
    .slice(2)
    .filter((line) => /^[ +]/.test(line))
    .map((line) => line.slice(1))
    .join("\n");
};

// Prebuild copies widgets/ios/Module.swift over the patched file and then runs
// `npm install`, which applies the patch again. That only works when both
// versions are identical; otherwise the iOS build stops in the prebuild phase.
it("keeps the expo-widgets patch in sync with widgets/ios/Module.swift", () => {
  const patch = fs.readFileSync(path.join(root, PATCH), "utf8");
  const module = fs.readFileSync(
    path.join(root, "widgets/ios/Module.swift"),
    "utf8",
  );
  expect(`${patchedContent(patch, TARGET)}\n}`).toBe(module.trimEnd());
});
