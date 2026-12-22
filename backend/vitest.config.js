import { defineConfig } from "vitest/config";

const config = defineConfig({
  test: {
    setupFiles: ["./tests/setup.js"],
    fileParallelism: false,
  },
});

export default config;
