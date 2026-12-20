import { useState } from 'react'
import { Card, Button, Field, inputCls } from '../components/ui'

// Intentional bugs:
// 1. "Save" shows success every other click without saving.
// 2. Email validation accepts anything containing "@".
// 3. Name input resets to its initial value after saving.
export function ProfileSettings() {
  const initialName = 'Ada Lovelace'
  const [name, setName] = useState(initialName)
  const [email, setEmail] = useState('ada@example.com')
  const [saved, setSaved] = useState({ name: initialName, email: 'ada@example.com' })
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [clicks, setClicks] = useState(0)

  const save = () => {
    const n = clicks + 1
    setClicks(n)
    if (!/^[^@\s]+@[^@\s]+$/.test(email)) {
      setMessage({ kind: 'err', text: 'Enter a valid email address.' })
      return
    }
    if (n % 2 === 0) {
      // BUG: pretends to save without persisting
      setMessage({ kind: 'ok', text: 'Profile saved.' })
      return
    }
    setSaved({ name, email })
    setMessage({ kind: 'ok', text: 'Profile saved.' })
    setName(initialName) // BUG: resets name after saving
  }

  return (
    <Card title="Profile Settings" badge="Intentional bugs">
      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-2xl font-semibold text-blue-700">
          {name.trim().charAt(0).toUpperCase() || '?'}
        </div>
        <div className="grid gap-3">
          <Field label="Name">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email">
            <input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <div>
            <Button onClick={save}>Save Changes</Button>
          </div>
        </div>
      </div>
      {message && (
        <p className={`mt-3 text-sm ${message.kind === 'ok' ? 'text-emerald-700' : 'text-red-600'}`}>{message.text}</p>
      )}
      <p className="mt-2 text-xs text-slate-500">
        Stored profile: <span data-testid="stored-profile">{saved.name} · {saved.email}</span>
      </p>
    </Card>
  )
}
