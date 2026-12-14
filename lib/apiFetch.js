// Thin wrapper over fetch() for our own /api/* routes. The session rides in
// an HttpOnly cookie (lib/session.js), so nothing is attached here; a 401
// means the cookie is missing or expired, so send the browser to /login and
// bring it back to the page it was on.
export async function apiFetch(url, options = {}) {
  const res = await fetch(url, options)
  if (res.status === 401 && typeof window !== 'undefined' && window.location.pathname !== '/login') {
    const next = window.location.pathname + window.location.search
    window.location.assign(`/login?next=${encodeURIComponent(next)}`)
  }
  return res
}
