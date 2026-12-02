// Bundles the background alerts runner into one file the plugin can load (plan Task 31).
// Output goes to public/, so `ng build` copies it and `cap sync` puts it in the Android assets.
import { build } from 'esbuild';

await build({
  entryPoints: ['src/runners/alerts-runner.ts'],
  outfile: 'public/runners/alerts-runner.js',
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
});
