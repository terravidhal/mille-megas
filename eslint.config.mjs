import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Vendored PrequelUI Animate icon sources. Their animation controller
    // predates the React Compiler rules and is kept verbatim so the motion
    // behaviour stays identical to the library.
    files: ["components/icons/**/*.{ts,tsx}"],
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/exhaustive-deps": "off",
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "test-results/**",
    "playwright-report/**",
    "_ref/**",
    "captures/**",
    "public/ffmpeg/ffmpeg-core.js",
    "public/ffmpeg/licenses/**",
  ]),
]);

export default eslintConfig;
