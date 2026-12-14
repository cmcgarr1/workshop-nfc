import crypto from 'crypto'

// SERVER-ONLY. Passcode gate for the whole app (added 2026-12-13 after the
// security review found /api/* answering anyone). One shared passcode, set
// as APP_PASSCODE in Vercel; a correct entry earns a signed, HttpOnly cookie.
// Fails closed: with APP_PASSCODE or SESSION_SECRET unset nobody gets in.

export const SESSION_COOKIE = 'nfc_session'
export const SESSION_MAX_AGE_S = 60 * 60 * 24 * 90 // 90 days: phone scans ask once a season

function secret() {
  const s = process.env.SESSION_SECRET
  return s && s.length >= 32 ? s : null
}

function sign(payload, key) {
  return crypto.createHmac('sha256', key).update(payload).digest('base64url')
}

function safeEqual(a, b) {
  // Compare digests so length differences leak nothing and never throw.
  const da = crypto.createHash('sha256').update(String(a)).digest()
  const db = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(da, db)
}

export function passcodeMatches(candidate) {
  const expected = process.env.APP_PASSCODE
  if (!expected || !secret() || typeof candidate !== 'string' || !candidate) return false
  return safeEqual(candidate, expected)
}

export function makeSessionToken(nowMs = Date.now()) {
  const key = secret()
  if (!key) return null
  const exp = String(Math.floor(nowMs / 1000) + SESSION_MAX_AGE_S)
  return `${exp}.${sign(exp, key)}`
}

export function verifySessionToken(token, nowMs = Date.now()) {
  const key = secret()
  if (!key || typeof token !== 'string') return false
  const dot = token.indexOf('.')
  if (dot <= 0) return false
  const exp = token.slice(0, dot)
  const sig = token.slice(dot + 1)
  if (!/^\d+$/.test(exp)) return false
  if (!safeEqual(sig, sign(exp, key))) return false
  return Number(exp) * 1000 > nowMs
}

export function readSessionCookie(req) {
  const header = req?.headers?.cookie || ''
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq > 0 && part.slice(0, eq).trim() === SESSION_COOKIE) return part.slice(eq + 1).trim()
  }
  return null
}

export function hasValidSession(req) {
  return verifySessionToken(readSessionCookie(req))
}

export function sessionCookieHeader(token) {
  const secure = process.env.NODE_ENV === 'production' ? ' Secure;' : ''
  return token
    ? `${SESSION_COOKIE}=${token}; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=${SESSION_MAX_AGE_S}`
    : `${SESSION_COOKIE}=; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=0`
}
