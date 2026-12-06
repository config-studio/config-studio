import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { existsSync, readFileSync } from 'fs';

const pkg = JSON.parse(readFileSync(path.resolve(__dirname, './package.json'), 'utf-8'));
const localUiRoot = path.resolve(__dirname, '../../config-studio-ui/src');
const useLocalUi = process.env.UI_LOCAL !== '0' && existsSync(localUiRoot);

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version || '0.0.0'),
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'lucide-react'],
    alias: useLocalUi
      ? [
          { find: '@config-studio/ui/tokens.css', replacement: path.join(localUiRoot, 'styles/tokens.css') },
          { find: '@config-studio/ui/styles.css', replacement: path.resolve(__dirname, '../../config-studio-ui/dist/styles.css') },
          { find: '@config-studio/ui', replacement: path.join(localUiRoot, 'index.ts') },
        ]
      : [],
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'lucide-react'],
          'vendor-parsers': ['yaml', 'smol-toml'],
          'vendor-monaco': ['@monaco-editor/react'],
        },
      },
    },
  },
});
