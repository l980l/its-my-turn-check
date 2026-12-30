import js from "@eslint/js";
import globals from "globals";

// The conventions behind these rules are written down in docs/ARCHITECTURE.md.
const conventions = {
  "prefer-const": "error",
  "no-var": "error",
  "one-var": ["error", "never"],
  "prefer-template": "error",
  "object-shorthand": ["error", "always", { avoidQuotes: true, ignoreConstructors: true }],
  "arrow-body-style": ["error", "as-needed"],
  "prefer-arrow-callback": "error",
  "no-else-return": "error",
  "no-lonely-if": "error",
  "no-useless-return": "error",
  "no-unneeded-ternary": "error",
  "no-nested-ternary": "error",
  eqeqeq: ["error", "always", { null: "ignore" }],
  "no-unused-vars": ["error", { argsIgnorePattern: "^_", caughtErrors: "none", ignoreRestSiblings: true }],
  "no-empty": ["error", { allowEmptyCatch: true }],
};

export default [
  { ignores: ["dist/", "android/", "node_modules/", "docs/", ".omc/", "video/edit/out/"] },
  // TypeScript needs its own parser; Prettier formats these.
  { ignores: ["supabase/", "video/edit/src/"] },
  // Measure the trait fusion that the game no longer has, or are local notes that are not in the repository.
  { ignores: ["scripts/simulate-trait-balance.cjs", "scripts/*-fun.cjs"] },
  js.configs.recommended,
  { rules: conventions },
  {
    files: ["src/**/*.js"],
    languageOptions: { sourceType: "module", globals: globals.browser },
    rules: { complexity: ["error", 18], "max-depth": ["error", 4] },
  },
  {
    files: ["i18n.js", "ui-scale.js"],
    languageOptions: { sourceType: "script", globals: { ...globals.browser, process: "readonly", module: "writable" } },
  },
  { files: ["video/**/*.js"], languageOptions: { sourceType: "script", globals: globals.browser } },
  { files: ["scripts/**/*.cjs"], languageOptions: { sourceType: "commonjs", globals: globals.node } },
  {
    files: ["scripts/**/*.mjs", "video/**/*.mjs", "*.mjs"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
