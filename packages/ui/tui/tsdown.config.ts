import { defineConfig } from 'tsdown'

/**
 * The TUI ships THREE entries: the plugin (`index`), the prompt-value service
 * (`prompt`), and the invariant companion (`invariant`), referenced by
 * package.json `exports`. Declarations come from `tsc -b` (dts: false),
 * matching every package.
 */
export default defineConfig({
  entry: ['lib/types/index.js', 'lib/types/prompt.js', 'lib/types/invariant.js'],
  outDir: 'lib',
  format: ['esm'],
  platform: 'node',
  target: 'es2024',
  fixedExtension: false,
  dts: false,
  clean: false,
})
