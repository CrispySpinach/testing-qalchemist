import { useState } from 'react'
import { Card, Button, Field, inputCls } from '../components/ui'

type Errors = Partial<Record<'username' | 'email' | 'password' | 'confirm', string>>

// Intentional bugs:
// 1. Confirm password only checks length, not equality with password.
// 2. Empty fields pass validation when every field is empty.
// 3. Validation errors are never cleared when the input is corrected.
export function FormValidation() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState<string | null>(null)

  const submit = () => {
    const e: Errors = {}
    const allEmpty = !username && !email && !password && !confirm
    if (!allEmpty) {
      if (!username.trim()) e.username = 'Username is required.'
      if (!email.trim()) e.email = 'Email is required.'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email.'
      if (!password) e.password = 'Password is required.'
      else if (password.length < 8) e.password = 'Password must be at least 8 characters.'
      // BUG: compares lengths instead of values
      if (confirm && confirm.length !== password.length) e.confirm = 'Passwords do not match.'
    }
    setErrors(e)
    if (Object.keys(e).length === 0) {
      setSubmitted(`${username || '(no username)'} <${email || 'no email'}>`)
    } else {
      setSubmitted(null)
    }
  }

  return (
    <Card title="Form Validation" badge="Intentional bugs">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(ev) => {
          ev.preventDefault()
          submit()
        }}
      >
        <Field label="Username" error={errors.username}>
          <input className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" error={errors.password}>
          <input className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label="Confirm Password" error={errors.confirm}>
          <input className={inputCls} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit">Submit</Button>
        </div>
      </form>
      {submitted && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Registered: {submitted}</p>}
    </Card>
  )
}
