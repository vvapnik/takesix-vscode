// Bundles the extension (Node, CommonJS) and the preview (browser, one
// script plus the viewer's CSS) into dist/, and copies the JSON Schema that
// VS Code uses to check .takesix.json files.
import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import * as esbuild from 'esbuild'

const require = createRequire(import.meta.url)
const watch = process.argv.includes('--watch')
mkdirSync('dist', { recursive: true })
copyFileSync(require.resolve('@takesix/core/schema.json'), 'dist/takesix.schema.json')
copyFileSync(require.resolve('@takesix/react/style.css'), 'dist/webview.css')

const common = { bundle: true, minify: !watch, sourcemap: watch, logLevel: 'info' }
const contexts = await Promise.all([
  esbuild.context({ ...common, entryPoints: ['src/extension.ts'], outfile: 'dist/extension.js', platform: 'node', format: 'cjs', target: 'node20', external: ['vscode'] }),
  esbuild.context({ ...common, entryPoints: ['src/webview/main.tsx'], outfile: 'dist/webview.js', platform: 'browser', format: 'iife', target: 'es2022', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' } }),
])
if (watch) await Promise.all(contexts.map(c => c.watch()))
else {
  await Promise.all(contexts.map(c => c.rebuild()))
  await Promise.all(contexts.map(c => c.dispose()))
}
