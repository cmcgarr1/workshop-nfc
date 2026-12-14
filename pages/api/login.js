import { passcodeMatches, makeSessionToken, sessionCookieHeader, hasValidSession } from '../../lib/session'

// POST   { passcode } -> sets the session cookie on a match
// GET                 -> { signedIn } so the login page can skip itself
// DELETE              -> clears the cookie
export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ signedIn: hasValidSession(req) })
  }
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', sessionCookieHeader(null))
    return res.status(200).json({ ok: true })
  }
  if (req.method !== 'POST') return res.status(405).end()

  const passcode = req.body?.passcode
  if (!passcodeMatches(passcode)) {
    // Flat delay on every miss: slows guessing without any shared store.
    await new Promise(r => setTimeout(r, 750))
    return res.status(401).json({ error: 'Wrong passcode' })
  }
  const token = makeSessionToken()
  if (!token) return res.status(401).json({ error: 'Wrong passcode' })
  res.setHeader('Set-Cookie', sessionCookieHeader(token))
  return res.status(200).json({ ok: true })
}
