import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';
import { existsSync } from 'fs';

const localUiRoot = path.resolve(__dirname, '../../config-studio-ui/src');
const useLocalUi = process.env.UI_LOCAL !== '0' && existsSync(localUiRoot);

export default defineConfig({
  plugins: [react()],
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
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
  },
});
