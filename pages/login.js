import { useState } from 'react'
import { useRouter } from 'next/router'

// Only same-site paths are honoured, so ?next= can never bounce off-site.
function safeNext(next) {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/inventory'
}

export default function Login() {
  const router = useRouter()
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const r = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    })
    setBusy(false)
    if (r.ok) {
      // Full navigation so every page refetches with the new cookie.
      window.location.assign(safeNext(router.query.next))
    } else {
      setError('Wrong passcode')
      setPasscode('')
    }
  }

  return (
    <div className="page">
      <form className="card" onSubmit={submit}>
        <div className="item-name" style={{ marginBottom: 12 }}>Workshop inventory</div>
        <input
          type="password"
          autoComplete="current-password"
          placeholder="Passcode"
          value={passcode}
          onChange={e => setPasscode(e.target.value)}
          autoFocus
          style={{ width: '100%', marginBottom: 12 }}
        />
        {error && <div style={{ color: 'var(--danger-text)', fontSize: 13, marginBottom: 12 }}>{error}</div>}
        <button className="btn btn-primary" type="submit" disabled={busy || !passcode}>
          {busy ? 'Checking…' : 'Unlock'}
        </button>
      </form>
    </div>
  )
}
