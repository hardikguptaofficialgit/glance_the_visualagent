import { defineConfig, build as viteBuild } from 'vite';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync, existsSync, cpSync } from 'node:fs';
import { manifest } from './manifest.config';

const root = resolve(__dirname);
const outDir = resolve(root, 'dist');

async function buildContentScript(): Promise<void> {
  // Content scripts must be classic scripts (no import/export) unless type:module.
  // Bundle as a single IIFE so YouTube and other sites never hit SyntaxError.
  await viteBuild({
    configFile: false,
    root,
    base: './',
    publicDir: false,
    build: {
      outDir,
      emptyOutDir: false,
      sourcemap: true,
      minify: 'esbuild',
      lib: {
        entry: resolve(root, 'src/content/index.ts'),
        name: 'GlanceContent',
        formats: ['iife'],
        fileName: () => 'content.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
          entryFileNames: 'content.js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
    resolve: {
      alias: {
        '@': resolve(root, 'src'),
      },
    },
    logLevel: 'warn',
  });
}

export default defineConfig({
  root,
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
        background: resolve(root, 'src/background/index.ts'),
        popup: resolve(root, 'popup.html'),
        options: resolve(root, 'options.html'),
      },
      output: {
        entryFileNames: (chunk) => {
          if (chunk.name === 'background') return 'background.js';
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(root, 'src'),
    },
  },
  plugins: [
    {
      name: 'glance-write-manifest-and-content',
      async closeBundle() {
        await buildContentScript();
        mkdirSync(outDir, { recursive: true });
        writeFileSync(resolve(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
        const iconsSrc = resolve(root, 'public/icons');
        if (existsSync(iconsSrc)) {
          cpSync(iconsSrc, resolve(outDir, 'icons'), { recursive: true });
        }
      },
    },
  ],
});
