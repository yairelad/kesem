import { useState, type FormEvent } from 'react'
import { config } from '../../config'
import { navigate } from '../../lib/router'
import { login } from '../../lib/store'
import { LIMIT, passwordError } from '../../lib/validation'
import { Bloom, Button, Card, Field, Input, showFirstInvalid } from '../ui'

export default function LoginForm() {
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const error = tried ? passwordError(password) : undefined
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (passwordError(password)) return showFirstInvalid(e.currentTarget)
    if (busy) return
    setBusy(true)
    if (!(await login(password))) setBusy(false)
  }

  return (
    <main className="stagger mx-auto grid min-h-dvh max-w-md content-center justify-items-stretch gap-5 px-5">
      <Bloom className="size-12 justify-self-center text-brand" />
      <h1 className="text-center text-3xl">ניהול · {config.shortName}</h1>
      <Card>
        <form onSubmit={submit} noValidate className="grid gap-3">
          <Field label="סיסמת ניהול" error={error}>{(id, d) => <Input id={id} aria-describedby={d} maxLength={LIMIT.password} type="password" dir="ltr" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />}</Field>
          <Button type="submit" disabled={busy}>כניסה</Button>
        </form>
      </Card>
      <Button variant="ghost" onClick={() => navigate('/')}>חזרה לאתר</Button>
    </main>
  )
}
