import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        editor: 'editor.html',
        bench: 'bench.html',
      },
    },
  },
});
