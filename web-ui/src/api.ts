const TOKEN_STORAGE_KEY = 'nb_admin_token'

export function getInitialToken(): string {
  try {
    const params = new URLSearchParams(window.location.search)
    const fromURL = params.get('token')?.trim()
    if (fromURL) {
      localStorage.setItem(TOKEN_STORAGE_KEY, fromURL)
      params.delete('token')
      const next = params.toString()
      const cleanURL = window.location.pathname + (next ? `?${next}` : '') + window.location.hash
      window.history.replaceState({}, '', cleanURL)
      return fromURL
    }
    return localStorage.getItem(TOKEN_STORAGE_KEY)?.trim() ?? ''
  } catch {
    return ''
  }
}

export function persistToken(token: string): void {
  try {
    const trimmed = token.trim()
    if (trimmed) {
      localStorage.setItem(TOKEN_STORAGE_KEY, trimmed)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest<T = any>(
  token: string,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const resp = await fetch(path, { ...options, headers })
  const text = await resp.text()
  let data: any = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { raw: text }
    }
  }
  if (!resp.ok) {
    const msg = data?.error || data?.message || `HTTP ${resp.status}`
    const err = new Error(msg) as Error & { status?: number }
    err.status = resp.status
    throw err
  }
  return data as T
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

export function formatTime(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleTimeString('zh-CN', { hour12: false })
}
