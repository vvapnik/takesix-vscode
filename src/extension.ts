import * as vscode from 'vscode'

// Preview panels for .takesix.json files: one per file, fed with the text of
// the open document (saved or not) on every change.

const VIEW_TYPE = 'takesix.preview'
const DIAGRAM = /\.takesix\.json$/i

const panels = new Map<string, vscode.WebviewPanel>()

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('takesix.openPreviewToSide', (uri?: vscode.Uri) => open(context, uri, vscode.ViewColumn.Beside)),
    vscode.commands.registerCommand('takesix.openPreview', (uri?: vscode.Uri) => open(context, uri, vscode.ViewColumn.Active)),
    vscode.window.registerWebviewPanelSerializer(VIEW_TYPE, {
      async deserializeWebviewPanel(panel, state: { uri?: string } | undefined) {
        if (!state?.uri) return panel.dispose()
        attach(context, panel, vscode.Uri.parse(state.uri))
      },
    }),
    vscode.workspace.onDidChangeTextDocument(event => schedule(event.document)),
    vscode.workspace.onDidOpenTextDocument(document => schedule(document)),
  )
}

export function deactivate(): void {
  panels.clear()
}

async function open(context: vscode.ExtensionContext, uri: vscode.Uri | undefined, column: vscode.ViewColumn): Promise<void> {
  const target = uri ?? vscode.window.activeTextEditor?.document.uri
  if (!target || !DIAGRAM.test(target.path)) {
    void vscode.window.showInformationMessage('Open a .takesix.json file to preview it.')
    return
  }
  const existing = panels.get(target.toString())
  if (existing) {
    existing.reveal(column, true)
    return
  }
  const panel = vscode.window.createWebviewPanel(VIEW_TYPE, title(target), { viewColumn: column, preserveFocus: column === vscode.ViewColumn.Beside }, options(context))
  attach(context, panel, target)
}

function options(context: vscode.ExtensionContext): vscode.WebviewOptions & vscode.WebviewPanelOptions {
  return {
    enableScripts: true,
    // The preview reads only its own script and styles
    localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'dist')],
  }
}

function attach(context: vscode.ExtensionContext, panel: vscode.WebviewPanel, uri: vscode.Uri): void {
  const key = uri.toString()
  panels.set(key, panel)
  panel.title = title(uri)
  panel.iconPath = vscode.Uri.joinPath(context.extensionUri, 'media', 'preview.svg')
  panel.webview.options = options(context)
  panel.webview.html = html(panel.webview, context.extensionUri, key)
  panel.webview.onDidReceiveMessage(async (message: { type?: string }) => {
    if (message?.type !== 'ready') return
    const document = await vscode.workspace.openTextDocument(uri)
    send(panel, document)
  })
  panel.onDidDispose(() => {
    if (panels.get(key) === panel) panels.delete(key)
  })
}

const timers = new Map<string, ReturnType<typeof setTimeout>>()

/** Sends the text after a short pause, so fast typing does not redraw on every key. */
function schedule(document: vscode.TextDocument): void {
  const key = document.uri.toString()
  const panel = panels.get(key)
  if (!panel) return
  clearTimeout(timers.get(key))
  timers.set(key, setTimeout(() => {
    timers.delete(key)
    send(panel, document)
  }, 120))
}

function send(panel: vscode.WebviewPanel, document: vscode.TextDocument): void {
  void panel.webview.postMessage({ type: 'update', text: document.getText() })
}

function title(uri: vscode.Uri): string {
  const name = uri.path.split('/').pop() ?? 'diagram'
  return `Preview ${name}`
}

function html(webview: vscode.Webview, root: vscode.Uri, uri: string): string {
  const nonce = Array.from({ length: 32 }, () => Math.floor(Math.random() * 36).toString(36)).join('')
  const script = webview.asWebviewUri(vscode.Uri.joinPath(root, 'dist', 'webview.js'))
  const style = webview.asWebviewUri(vscode.Uri.joinPath(root, 'dist', 'webview.css'))
  // No network: everything comes from the extension's own files
  const csp = [
    `default-src 'none'`,
    `script-src 'nonce-${nonce}'`,
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    `img-src ${webview.cspSource} data:`,
    `font-src ${webview.cspSource}`,
  ].join('; ')
  const attr = uri.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="${style}">
  <style>
    html, body, #root { height: 100%; margin: 0; padding: 0; }
    body { overflow: hidden; }
    .takesix-preview { height: 100%; }
    /* Links to a screen point into the webview, which no one can open: hide those buttons */
    .takesix-preview button[aria-label^="Copy link"] { display: none; }
    .takesix-preview-message { padding: 16px 20px; color: var(--vscode-foreground); font-family: var(--vscode-font-family); }
    .takesix-preview-message pre { white-space: pre-wrap; font-family: var(--vscode-editor-font-family); font-size: var(--vscode-editor-font-size); margin: 0; }
  </style>
</head>
<body>
  <div id="root" data-uri="${attr}"></div>
  <script nonce="${nonce}" src="${script}"></script>
</body>
</html>`
}
