import { useEffect, useState } from 'react'
import { Logo } from '../icons'
import { api, session } from '../social'
import './admin.css'

interface User {
  id: string
  email: string
  name: string
  created_at: string
  plan_at: string | null
  tasks: number
  files_size: number
  voice_at: string | null
  admin: boolean
}
interface Key {
  name: string
  label: string
  use: string
  set: boolean
  hint: string | null
  updated_at: string | null
}

const day = (s: string | null) => (s ? new Date(s).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
const size = (n: number) => (n <= 0 ? '—' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)

function KeyRow({ k, onChanged }: { k: Key; onChanged: () => void }) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      setValue('')
      onChanged()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="adm-key">
      <div className="adm-key-head">
        <strong>{k.label}</strong>
        <span className={`adm-pill${k.set ? ' is-on' : ''}`}>{k.set ? `zapisany ${k.hint ?? ''}` : 'brak klucza'}</span>
      </div>
      <p className="adm-muted">
        {k.use}
        {k.set && k.updated_at ? ` · zmieniony ${day(k.updated_at)}` : ''}
      </p>
      <form
        className="adm-key-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) void run(() => api('PUT', `/admin/keys/${k.name}`, { value: value.trim() }))
        }}
      >
        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={k.set ? 'Wklej nowy klucz, aby podmienić' : 'Wklej klucz API'}
          aria-label={`Klucz API: ${k.label}`}
          autoComplete="off"
          spellCheck={false}
        />
        <button className="btn" disabled={busy || !value.trim()}>
          Zapisz
        </button>
        {k.set && (
          <button
            type="button"
            className="btn btn--ghost"
            disabled={busy}
            onClick={() => {
              if (confirm(`Usunąć klucz ${k.label}?`)) void run(() => api('DELETE', `/admin/keys/${k.name}`))
            }}
          >
            Usuń
          </button>
        )}
      </form>
      {error && (
        <p className="adm-error" role="alert">
          {error}
        </p>
      )}
    </li>
  )
}

export default function Admin() {
  const [state, setState] = useState<'loading' | 'guest' | 'denied' | 'ok' | 'offline'>('loading')
  const [me, setMe] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [keys, setKeys] = useState<Key[]>([])
  const [query, setQuery] = useState('')

  const loadKeys = () =>
    api<{ keys: Key[] }>('GET', '/admin/keys')
      .then((r) => setKeys(r.keys))
      .catch(() => {})

  useEffect(() => {
    document.title = 'Administracja | Planline'
    if (!session()) return setState('guest')
    api<{ admin: boolean; email: string }>('GET', '/admin/me')
      .then(async (r) => {
        setMe(r.email)
        if (!r.admin) return setState('denied')
        const [u] = await Promise.all([api<{ users: User[] }>('GET', '/admin/users'), loadKeys()])
        setUsers(u.users)
        setState('ok')
      })
      .catch((e: { status?: number }) => setState(e.status === 401 ? 'guest' : 'offline'))
  }, [])

  const needle = query.trim().toLowerCase()
  const shown = needle ? users.filter((u) => u.email.toLowerCase().includes(needle) || u.name.toLowerCase().includes(needle)) : users
  const weekAgo = Date.now() - 7 * 86400_000
  const active = users.filter((u) => u.plan_at && new Date(u.plan_at).getTime() > weekAgo).length

  return (
    <div className="adm">
      <header className="adm-top">
        <a href="/" className="adm-brand" aria-label="Planline — wróć do aplikacji">
          <Logo size={26} />
          <span>Administracja</span>
        </a>
        {me && <span className="adm-muted">{me}</span>}
      </header>

      {state === 'loading' && <p className="adm-muted">Wczytuję…</p>}
      {state === 'guest' && (
        <div className="adm-card">
          <h1>Zaloguj się</h1>
          <p className="adm-muted">Panel jest dostępny po zalogowaniu kontem administratora. Zaloguj się w aplikacji i wróć pod ten adres.</p>
          <a className="btn" href="/">
            Przejdź do Planline
          </a>
        </div>
      )}
      {state === 'denied' && (
        <div className="adm-card">
          <h1>Brak dostępu</h1>
          <p className="adm-muted">Konto {me} nie jest administratorem.</p>
          <a className="btn" href="/">
            Wróć do Planline
          </a>
        </div>
      )}
      {state === 'offline' && (
        <div className="adm-card">
          <h1>Serwer nie odpowiada</h1>
          <p className="adm-muted">Spróbuj odświeżyć stronę za chwilę.</p>
        </div>
      )}

      {state === 'ok' && (
        <>
          <section className="adm-card">
            <h2>Klucze API</h2>
            <p className="adm-muted">Klucze są szyfrowane w bazie i nigdy nie wracają do przeglądarki — widać tylko cztery ostatnie znaki.</p>
            <ul className="adm-keys">
              {keys.map((k) => (
                <KeyRow key={k.name} k={k} onChanged={loadKeys} />
              ))}
            </ul>
          </section>

          <section className="adm-card">
            <div className="adm-users-head">
              <h2>Użytkownicy</h2>
              <span className="adm-muted">
                {users.length} kont · {active} aktywnych w ostatnich 7 dniach
              </span>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Szukaj po nazwie lub e-mailu" aria-label="Szukaj użytkownika" />
            </div>
            <div className="adm-table">
              <table>
                <thead>
                  <tr>
                    <th>Użytkownik</th>
                    <th>Dołączył</th>
                    <th>Ostatnia zmiana planu</th>
                    <th className="num">Zadania</th>
                    <th className="num">Pliki</th>
                    <th>Głos</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.name}</strong>
                        {u.admin && <span className="adm-pill is-on">admin</span>}
                        <br />
                        <span className="adm-muted">{u.email}</span>
                      </td>
                      <td>{day(u.created_at)}</td>
                      <td>{day(u.plan_at)}</td>
                      <td className="num">{u.tasks}</td>
                      <td className="num">{size(u.files_size)}</td>
                      <td>{day(u.voice_at)}</td>
                    </tr>
                  ))}
                  {!shown.length && (
                    <tr>
                      <td colSpan={6} className="adm-muted">
                        Brak wyników.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
