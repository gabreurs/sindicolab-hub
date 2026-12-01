// Compila o painel (painel-src, React + Tiptap) em public/_portal/assets/painel.js. Roda antes do vite build.
import { build } from 'esbuild';

await build({
  entryPoints: ['painel-src/main.tsx'],
  outfile: 'public/_portal/assets/painel.js',
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  jsx: 'automatic',
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
});
console.log('painel.js pronto');
