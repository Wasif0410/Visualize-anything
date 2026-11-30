import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

/** This project's folder, so .env files are found wherever the command is run from. */
const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  // The tour's profile and depth are fixed at build time (VITE_PROFILE and VITE_DEPTH in .env, or a
  // mode such as `--mode code` for .env.code), so the build only contains the active lessons and code.
  const env = loadEnv(mode, root, "VITE_");
  const profile = env.VITE_PROFILE === "code" ? "code" : "general";
  const depth = env.VITE_DEPTH === "overview" ? "overview" : "technical";
  return {
    root,
    envDir: root,
    plugins: [react()],
    define: { __PROFILE__: JSON.stringify(profile), __DEPTH__: JSON.stringify(depth) },
    server: { host: "127.0.0.1" },
    preview: { host: "127.0.0.1" },
  };
});
