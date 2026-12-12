import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { CSP } from './src/policy';

// The CSP is added at build time only: dev mode needs inline scripts and a websocket for hot reload.
const csp = (): Plugin => ({
  name: 'csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`),
});

// `base` is './' so the build works from any GitHub Pages sub-path.
export default defineConfig({
  base: './',
  plugins: [react(), csp()],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'] },
});
