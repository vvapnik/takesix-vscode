import { findBlock, formatIssues, parseDocument, type TakeSixDocument, type ViewAddress } from '@takesix/core'

export type Parsed = { ok: true; document: TakeSixDocument } | { ok: false; message: string }

/** The text of the editor as a diagram, or a message that says what to fix. */
export function parsePreview(text: string): Parsed {
  if (!text.trim()) return { ok: false, message: 'The file is empty. A diagram starts with { "takesix": "1.2", "title": "…", "blocks": [ … ] }.' }
  const result = parseDocument(text)
  if (result.ok) return { ok: true, document: result.document }
  const errors = result.issues.filter(i => i.severity === 'error')
  return { ok: false, message: `This diagram cannot be shown yet:\n${formatIssues(errors.length ? errors : result.issues)}` }
}

/** The screen to keep after an edit: the same one while its block still exists, else the top level. */
export function keepView(document: TakeSixDocument, view: ViewAddress): ViewAddress {
  if (!view) return null
  const id = 'in' in view ? view.in : view.at
  return findBlock(document, id) ? view : null
}

/** VS Code marks the webview's body with the kind of colour theme. */
export function themeFromBody(classes: DOMTokenList | string[]): 'light' | 'dark' {
  const list = Array.from(classes)
  return list.includes('vscode-dark') || list.includes('vscode-high-contrast') ? 'dark' : 'light'
}
