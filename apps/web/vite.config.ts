import { defineConfig } from "vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [viteReact(), babel({ presets: [reactCompilerPreset()] })],
});

export default config;
