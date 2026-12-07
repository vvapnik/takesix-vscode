import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { TakeSixDocument, ViewAddress } from '@takesix/core'
import { TakeSix } from '@takesix/react'
import { keepView, parsePreview, themeFromBody } from './preview'

// The preview inside VS Code: the extension posts the editor's text on every
// change; the diagram follows it and keeps the screen the reader is on.

declare function acquireVsCodeApi(): { postMessage(message: unknown): void; getState(): unknown; setState(state: unknown): void }

type Message = { type: 'update'; text: string }
// Kept by VS Code across reloads: the file (for restoring the panel) and the screen
type State = { uri: string; view: ViewAddress }

const vscode = acquireVsCodeApi()
const root = document.getElementById('root')!
const uri = root.dataset.uri ?? ''

function useTheme() {
  const [theme, setTheme] = useState(() => themeFromBody(document.body.classList))
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(themeFromBody(document.body.classList)))
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return theme
}

function Preview() {
  const theme = useTheme()
  const [diagram, setDiagram] = useState<TakeSixDocument | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [view, setView] = useState<ViewAddress>(() => (vscode.getState() as State | undefined)?.view ?? null)

  useEffect(() => {
    const onMessage = (event: MessageEvent<Message>) => {
      if (event.data?.type !== 'update') return
      const parsed = parsePreview(event.data.text)
      if (parsed.ok) {
        setDiagram(parsed.document)
        setMessage(null)
        setView(v => keepView(parsed.document, v))
      } else {
        // Keep the last good diagram out of sight: the message says what to fix
        setMessage(parsed.message)
      }
    }
    window.addEventListener('message', onMessage)
    vscode.postMessage({ type: 'ready' })
    return () => window.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => vscode.setState({ uri, view } satisfies State), [view])

  if (message) {
    return (
      <div className="takesix-preview-message" role="alert">
        <pre>{message}</pre>
      </div>
    )
  }
  if (!diagram) return null
  return <TakeSix className="takesix-preview" document={diagram} theme={theme} view={view} onViewChange={setView} />
}

createRoot(root).render(<Preview />)
