// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  { ignores: ["dist/*", "dist-*/*", ".expo/*"] },
  {
    rules: {
      // Reanimated's shared values are made to be written to, and React Compiler is off.
      "react-hooks/immutability": "off",
      // Plain apostrophes are fine in JSX text.
      "react/no-unescaped-entities": "off",
    },
  },
]);
