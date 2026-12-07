# TakeSix Diagrams for VS Code

Preview [TakeSix](https://takesix.vapnik.de/) diagrams next to their JSON. TakeSix is an open format that lets an AI agent answer with a diagram you can click into: at most six blocks per screen, and any block opens into up to six more.

## Features

- **Open Preview to the Side** for any `*.takesix.json` file: the button in the editor title bar, <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>K</kbd> <kbd>V</kbd>, or the command palette. **Open Preview** in the Explorer's context menu opens it in place.
- The preview follows your typing, saved or not, and stays on the screen you opened while that block exists.
- Light or dark, as your VS Code theme.
- Schema errors are underlined in the editor as you type, with hover help, from the TakeSix JSON Schema bundled with the extension. A diagram that cannot be shown says what to fix in the preview.
- No network: the preview loads only the extension's own files under a strict Content Security Policy. Your diagrams never leave the editor.

Works in VS Code and in editors that install from [Open VSX](https://open-vsx.org/), such as Cursor, Windsurf and VSCodium.

## Make a diagram

Ask your AI agent with the TakeSix skill or MCP server ([guide](https://takesix.vapnik.de/agents/)) to write a `.takesix.json` file, then open the preview to check it. The format is described [in plain words](https://takesix.vapnik.de/format/).

## Development

```bash
npm install
npm run build      # dist/: extension, preview bundle, schema
npm test           # preview logic
npm run package    # takesix-<version>.vsix
```

Press <kbd>F5</kbd> with this folder open to start an Extension Development Host.

## License

MIT. This project is developed with the help of [Claude Code](https://claude.com/claude-code) (Anthropic).
