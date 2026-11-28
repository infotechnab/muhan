// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*"],
  },
  {
    rules: {
      // Screens load data when they open and show a loading state while
      // they wait, which this rule reports. Kept as a hint, not an error.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);
