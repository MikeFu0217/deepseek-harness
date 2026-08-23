import { defineConfig } from 'tsdown'

/**
 * repl-demo ships FOUR entries: the plugin (`index`), its command-line provider
 * (`startup`), the invariant companion (`invariant`), and the CLI `bin`
 * (`bin`), referenced by package.json `bin`/`exports`. The root tsdown builds
 * only `lib/types/index.js`, so this override adds the other three.
 * Declarations come from `tsc -b` (dts: false), matching every package.
 */
export default defineConfig({
  entry: ['lib/types/index.js', 'lib/types/startup.js', 'lib/types/invariant.js', 'lib/types/bin.js'],
  outDir: 'lib',
  format: ['esm'],
  platform: 'node',
  target: 'es2024',
  fixedExtension: false,
  dts: false,
  clean: false,
})
