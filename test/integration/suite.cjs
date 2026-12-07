// Runs inside VS Code's extension host.
const assert = require('node:assert/strict')
const vscode = require('vscode')

const wait = ms => new Promise(r => setTimeout(r, ms))
async function until(check, what, timeout = 15000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const value = await check()
    if (value) return value
    await wait(200)
  }
  throw new Error(`Timed out waiting for ${what}`)
}

const previewTabs = () => vscode.window.tabGroups.all.flatMap(g => g.tabs)
  .filter(t => t.input instanceof vscode.TabInputWebview && t.input.viewType.endsWith('takesix.preview'))

exports.run = async function run() {
  const [folder] = vscode.workspace.workspaceFolders
  const good = vscode.Uri.joinPath(folder.uri, 'good.takesix.json')
  const bad = vscode.Uri.joinPath(folder.uri, 'bad.takesix.json')

  // 1. The command opens one preview beside the editor, titled after the file
  await vscode.window.showTextDocument(good)
  await vscode.commands.executeCommand('takesix.openPreviewToSide')
  const [tab] = await until(() => previewTabs().length && previewTabs(), 'the preview tab')
  assert.equal(tab.label, 'Preview good.takesix.json')
  assert.equal(tab.group.viewColumn, vscode.ViewColumn.Two)
  console.log('ok: preview opens beside the editor')

  // 2. Running it again reveals the same panel instead of a second one
  await vscode.window.showTextDocument(good, vscode.ViewColumn.One)
  await vscode.commands.executeCommand('takesix.openPreviewToSide')
  await wait(500)
  assert.equal(previewTabs().length, 1)
  console.log('ok: one preview per file')

  // 3. The bundled JSON Schema flags errors in the editor
  await vscode.window.showTextDocument(bad, vscode.ViewColumn.One)
  const diagnostics = await until(() => {
    const d = vscode.languages.getDiagnostics(bad)
    return d.length >= 2 && d
  }, 'schema diagnostics on bad.takesix.json')
  const messages = diagnostics.map(d => d.message).join(' | ')
  assert.match(messages, /colour/i)
  console.log(`ok: schema diagnostics: ${messages}`)

  // 4. A valid file has none
  await vscode.window.showTextDocument(good, vscode.ViewColumn.One)
  await wait(1500)
  assert.equal(vscode.languages.getDiagnostics(good).length, 0)
  console.log('ok: no diagnostics on a valid file')
}
