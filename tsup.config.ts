import { defineConfig } from "tsup";

export default defineConfig({
  format: ["cjs", "esm"],
  entry: ["index.ts", "async.ts", "jest.ts"],
  tsconfig: "tsconfig.build.json",
  dts: true,
  shims: true,
  clean: true,
  outDir: "build",
  skipNodeModulesBundle: true,
  sourcemap: true,
});
