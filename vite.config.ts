import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  server: { port: 3001 }, // на маке 3000 занят другим проектом
  resolve: { tsconfigPaths: true },
  // Плагин React должен идти после плагина Start
  plugins: [tailwindcss(), tanstackStart(), viteReact()],
});
