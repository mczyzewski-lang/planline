import { useEffect, useState, type ReactNode } from 'react'
import { Logo } from '../icons'
import { api, session } from '../social'
import Mail from './Mail'
import Overview from './Overview'
import Pipeline from './Pipeline'
import { IconsPage, KeysPage } from './Settings'
import Users from './Users'
import type { Key, Stage, User } from './shared'
import './admin.css'

const ico = (d: ReactNode) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
)
const NAV = [
  {
    group: 'Ludzie',
    items: [
      { id: 'przeglad', label: 'Przegląd', icon: ico(<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z" />) },
      { id: 'pipeline', label: 'Pipeline', icon: ico(<path d="M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z" />) },
      { id: 'uzytkownicy', label: 'Użytkownicy', icon: ico(<path d="M16 19v-1.500a3.500 3.500 0 0 0-3.500-3.500h-5A3.500 3.500 0 0 0 4 17.500V19M10 10.500a3.250 3.250 0 1 0 0-6.500 3.250 3.250 0 0 0 0 6.500zM20 19v-1.500a3.500 3.500 0 0 0-2.500-3.350M15.500 4.200a3.250 3.250 0 0 1 0 6.100" />) },
    ],
  },
  {
    group: 'Komunikacja',
    items: [{ id: 'emaile', label: 'E-maile', icon: ico(<path d="M4 6.500h16v11H4zM4 7l8 6 8-6" />) }],
  },
  {
    group: 'Ustawienia',
    items: [
      { id: 'klucze', label: 'Klucze API', icon: ico(<path d="M14.500 9.500a4 4 0 1 1-3.700 2.500L4 18.800V20h3v-2h2v-2h2l1.200-1.200M15.500 8.500h.010" />) },
      { id: 'ikony', label: 'Ikony zadań', icon: ico(<path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9 14.500c.800 1 1.800 1.500 3 1.500s2.200-.500 3-1.500M9.500 10h.010M14.500 10h.010" />) },
    ],
  },
]
const IDS = NAV.flatMap((g) => g.items.map((i) => i.id))
const fromHash = () => {
  const id = location.hash.slice(1).split('/')[0]
  return IDS.includes(id) ? id : 'przeglad'
}

export default function Admin() {
  const [state, setState] = useState<'loading' | 'guest' | 'denied' | 'ok' | 'offline'>('loading')
  const [me, setMe] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [stages, setStages] = useState<Stage[]>([])
  const [keys, setKeys] = useState<Key[]>([])
  const [view, setView] = useState(fromHash)

  const loadKeys = () =>
    api<{ keys: Key[] }>('GET', '/admin/keys')
      .then((r) => setKeys(r.keys))
      .catch(() => {})

  useEffect(() => {
    document.title = 'Administracja | Planline'
    const onHash = () => setView(fromHash())
    window.addEventListener('hashchange', onHash)
    if (!session()) setState('guest')
    else
      api<{ admin: boolean; email: string }>('GET', '/admin/me')
        .then(async (r) => {
          setMe(r.email)
          if (!r.admin) return setState('denied')
          const [u] = await Promise.all([api<{ users: User[]; stages: Stage[] }>('GET', '/admin/users'), loadKeys()])
          setUsers(u.users)
          setStages(u.stages)
          setState('ok')
        })
        .catch((e: { status?: number }) => setState(e.status === 401 ? 'guest' : 'offline'))
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  if (state !== 'ok')
    return (
      <div className="adm adm--gate">
        <a href="/" className="adm-brand" aria-label="Planline - wróć do aplikacji">
          <Logo size={26} />
          <span>Administracja</span>
        </a>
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
      </div>
    )

  const missing = keys.filter((k) => !k.set).length
  return (
    <div className="adm adm--app">
      <aside className="adm-side">
        <a href="/" className="adm-brand" aria-label="Planline - wróć do aplikacji">
          <Logo size={26} />
          <span>Administracja</span>
        </a>
        <nav aria-label="Sekcje panelu">
          {NAV.map((g) => (
            <div className="adm-nav-group" key={g.group}>
              <p>{g.group}</p>
              {g.items.map((i) => (
                <a key={i.id} href={`#${i.id}`} className={`adm-nav${view === i.id ? ' is-on' : ''}`} aria-current={view === i.id ? 'page' : undefined}>
                  {i.icon}
                  <span>{i.label}</span>
                  {i.id === 'klucze' && missing > 0 && <em title="Brakujące klucze">{missing}</em>}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <p className="adm-side-foot adm-muted">{me}</p>
      </aside>
      <main className="adm-main">
        {view === 'przeglad' && <Overview users={users} stages={stages} />}
        {view === 'pipeline' && <Pipeline users={users} stages={stages} />}
        {view === 'uzytkownicy' && <Users users={users} stages={stages} />}
        {view === 'emaile' && <Mail stages={stages} users={users} />}
        {view === 'klucze' && <KeysPage keys={keys} reload={loadKeys} />}
        {view === 'ikony' && <IconsPage />}
      </main>
    </div>
  )
}
