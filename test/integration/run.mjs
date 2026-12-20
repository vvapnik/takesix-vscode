// Runs the extension in a real VS Code with a throwaway profile and checks
// it there: `npm run test:vscode`. VSCODE_PATH points at an installed VS Code
// (e.g. /Applications/Visual Studio Code.app/Contents/MacOS/Code); without it
// @vscode/test-electron downloads one.
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { runTests } from '@vscode/test-electron'

const workspace = mkdtempSync(join(tmpdir(), 'takesix-vscode-ws-'))
writeFileSync(join(workspace, 'good.takesix.json'), JSON.stringify({
  takesix: '1.3',
  title: 'Shop',
  // `figure` came with format 1.3: an older bundled schema would flag it
  blocks: [{ id: 'api', at: 'A1:B2', title: 'API', figure: "<svg viewBox='0 0 60 40'><rect x='5' y='5' width='50' height='30' fill='#30a46c'/></svg>" }, { id: 'db', at: 'C1:D2', title: 'Database' }],
}, null, 2))
// "colour" is not a block field and "at" must be a grid area: the schema flags both
writeFileSync(join(workspace, 'bad.takesix.json'), '{\n  "takesix": "1.2",\n  "title": "Shop",\n  "blocks": [{ "id": "api", "at": 42, "title": "API", "colour": "red" }]\n}\n')

await runTests({
  vscodeExecutablePath: process.env.VSCODE_PATH || undefined,
  extensionDevelopmentPath: resolve('.'),
  extensionTestsPath: resolve('test/integration/suite.cjs'),
  launchArgs: [workspace, '--disable-extensions', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'takesix-vscode-ud-'))}`],
})
