import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync, existsSync, cpSync } from 'node:fs';
import { manifest } from './manifest.config';

export default defineConfig({
  root: resolve(__dirname),
  base: './',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    minify: 'esbuild',
    modulePreload: false,
    rollupOptions: {
      input: {
        background: resolve(__dirname, 'src/background/index.ts'),
        content: resolve(__dirname, 'src/content/index.ts'),
        popup: resolve(__dirname, 'popup.html'),
        options: resolve(__dirname, 'options.html'),
      },
      output: {
        entryFileNames: (chunk) => {
          if (chunk.name === 'background') return 'background.js';
          if (chunk.name === 'content') return 'content.js';
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  plugins: [
    {
      name: 'visual-agent-write-manifest',
      closeBundle() {
        const outDir = resolve(__dirname, 'dist');
        mkdirSync(outDir, { recursive: true });
        writeFileSync(resolve(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
        const iconsSrc = resolve(__dirname, 'public/icons');
        if (existsSync(iconsSrc)) {
          cpSync(iconsSrc, resolve(outDir, 'icons'), { recursive: true });
        }
      },
    },
  ],
});
