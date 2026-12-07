import { describe, expect, it } from 'vitest'
import { keepView, parsePreview, themeFromBody } from '../src/webview/preview'

const example = JSON.stringify({
  takesix: '1.2',
  title: 'Shop',
  blocks: [
    { id: 'api', at: 'A1:B2', title: 'API', children: [{ id: 'auth', at: 'A1:B1', title: 'Auth' }] },
    { id: 'db', at: 'C1:D2', title: 'Database' },
  ],
})

describe('parsePreview', () => {
  it('reads a valid diagram', () => {
    const parsed = parsePreview(example)
    expect(parsed.ok && parsed.document.title).toBe('Shop')
  })
  it('explains an empty file', () => {
    expect(parsePreview('  ')).toMatchObject({ ok: false, message: expect.stringContaining('empty') })
  })
  it('explains broken JSON and schema errors', () => {
    expect(parsePreview('{ "takesix": ')).toMatchObject({ ok: false, message: expect.stringContaining('cannot be shown yet') })
    const noBlocks = parsePreview('{"takesix":"1.2","title":"x"}')
    expect(noBlocks.ok).toBe(false)
  })
})

describe('keepView', () => {
  const parsed = parsePreview(example)
  if (!parsed.ok) throw new Error('example')
  it('keeps a screen whose block exists', () => {
    expect(keepView(parsed.document, { in: 'api' })).toEqual({ in: 'api' })
    expect(keepView(parsed.document, { at: 'auth' })).toEqual({ at: 'auth' })
  })
  it('goes to the top when the block is gone', () => {
    expect(keepView(parsed.document, { in: 'gone' })).toBeNull()
    expect(keepView(parsed.document, null)).toBeNull()
  })
})

describe('themeFromBody', () => {
  it('follows the VS Code theme kind', () => {
    expect(themeFromBody(['vscode-light'])).toBe('light')
    expect(themeFromBody(['vscode-dark'])).toBe('dark')
    expect(themeFromBody(['vscode-high-contrast'])).toBe('dark')
    expect(themeFromBody(['vscode-high-contrast-light'])).toBe('light')
  })
})
