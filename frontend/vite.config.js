import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// y-monaco imports 'monaco-editor/esm/vs/editor/editor.api.js', a path that monaco-editor
// 0.5x no longer exports (its files moved behind an "exports" map). This points that
// import at the same file, so y-monaco and the app share one Monaco instance.
const monacoEditorApi = fileURLToPath(new URL('./node_modules/monaco-editor/esm/vs/editor/editor.api.js', import.meta.url));

// Tailwind CSS v4 runs as a Vite plugin: no tailwind.config.js or postcss.config.js needed.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [{ find: /^monaco-editor\/esm\/vs\/editor\/editor\.api(\.js)?$/, replacement: monacoEditorApi }],
  },
  server: { port: 5173 },
});
