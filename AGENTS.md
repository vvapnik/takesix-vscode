# AGENTS.md

Notes for AI coding agents working in this repository. This project is developed with the help of [Claude Code](https://claude.com/claude-code) (Anthropic). Commits are authored and reviewed by the maintainer.

- `src/extension.ts` runs in the extension host (Node, bundled to CommonJS, `vscode` external). `src/webview/` runs in the preview (browser, React bundled in). `scripts/build.mjs` builds both into `dist/` and copies the JSON Schema from `@takesix/core`.
- The preview must stay offline: no requests outside `dist/`, the CSP in `extension.ts` stays strict. Do not enable the viewer's menu.
- Logic that does not need VS Code goes into `src/webview/preview.ts` and gets a test in `test/`.
- Checks before handing work back: `npm test`, `npm run typecheck`, `npm run build`, `npm run package`.
- Commits follow Conventional Commits, in English.
