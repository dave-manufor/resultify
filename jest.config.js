const { createDefaultPreset } = require("ts-jest");

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
module.exports = {
  testEnvironment: "node",
  setupFilesAfterEnv: ["<rootDir>/jest.ts"],
  testPathIgnorePatterns: ["/node_modules/", "/integration/"],
  transform: {
    ...tsJestTransformCfg,
  },
};