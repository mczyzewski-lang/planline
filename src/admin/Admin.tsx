import { Fragment, useEffect, useState } from 'react'
import { Logo } from '../icons'
import { api, session } from '../social'
import { TASK_ICONS, TaskIcon } from '../taskIcons'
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
  shop: Shop
}
interface Shop {
  /** grosze, tylko prawdziwe płatności */
  paid: number
  plan: boolean
  video: boolean
  trial: boolean
  test: boolean
}
interface Order {
  id: string
  product: string
  mode: 'demo' | 'test' | 'live'
  paid: boolean
  trial: boolean
  upsell: boolean
  amount: number
  created_at: string
}
interface Detail {
  user: { id: string; email: string; name: string; created_at: string; calendar: boolean }
  shop: Shop
  orders: Order[]
  events: { name: string; at: string; props: Record<string, string | number | boolean> }[]
  spaces: { owned: number; joined: number }
  voice: { total: number; last: string | null }
  last_login: string | null
  trial_days: number
}
interface Key {
  name: string
  label: string
  use: string
  set: boolean
  hint: string | null
  updated_at: string | null
}

const day = (s: string | null) => (s ? new Date(s).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' }) : '-')
const size = (n: number) => (n <= 0 ? '-' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)

const zl = (grosze: number) => `${(grosze / 100).toLocaleString('pl-PL')} zł`
const moment = (s: string) => new Date(s).toLocaleString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const MODE = { live: '', test: 'płatność testowa', demo: 'demo, bez płatności' }

/** Nazwy zdarzeń po ludzku; nieznane pokazujemy tak, jak przyszły. */
const EVENT: Record<string, string> = {
  DoersLandingViewed: 'Wejście na stronę wyzwania',
  VSLStarted: 'Włączył wideo sprzedażowe',
  VSLProgress: 'Ogląda wideo sprzedażowe',
  ChallengeCTAClicked: 'Kliknął przycisk wyzwania',
  SignupStarted: 'Zaczął zakładać konto',
  SignupCompleted: 'Założył konto',
  ChallengeJoined: 'Dołączył do wyzwania',
  FirstTaskCompleted: 'Ukończył pierwsze zadanie',
  ChallengeTaskCompleted: 'Ukończył zadanie wyzwania',
  Day3Active: 'Aktywny 3. dnia',
  Day7Active: 'Aktywny 7. dnia',
  Day30Active: 'Aktywny 30. dnia',
  ChallengeCompleted: 'Ukończył wyzwanie',
  ProgressShared: 'Udostępnił postęp',
  OfferViewed: 'Zobaczył ofertę',
  CheckoutStarted: 'Zaczął płatność',
  PlanPageViewed: 'Wejście na stronę gotowego planu',
  PlanVideoStarted: 'Włączył wideo o planie',
  PlanCheckoutStarted: 'Zaczął kupować plan',
  PlanPurchased: 'Kupił plan',
  PlanLoaded: 'Wgrał plan do kalendarza',
  TrialStarted: 'Rozpoczął okres próbny',
  UpsellViewed: 'Zobaczył ofertę wideo',
  UpsellPurchased: 'Kupił wideo do planu',
  UpsellDeclined: 'Odrzucił wideo do planu',
}
const KEY_EVENTS = ['PlanPurchased', 'UpsellPurchased', 'TrialStarted', 'SignupCompleted', 'PlanLoaded']

function Badges({ shop }: { shop: Shop }) {
  if (!shop.plan && !shop.paid) return <span className="adm-muted">-</span>
  return (
    <>
      {shop.paid > 0 && <strong>{zl(shop.paid)}</strong>} {shop.plan && <span className="adm-pill is-on">plan</span>}
      {shop.video && <span className="adm-pill is-on">wideo</span>}
      {shop.trial && <span className="adm-pill">trial</span>}
      {shop.test && <span className="adm-pill">test</span>}
    </>
  )
}

function UserDetail({ id }: { id: string }) {
  const [d, setD] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api<Detail>('GET', `/admin/users/${id}`)
      .then(setD)
      .catch((e: Error) => setError(e.message))
  }, [id])
  if (error) return <p className="adm-error">{error}</p>
  if (!d) return <p className="adm-muted">Wczytuję historię…</p>
  const trialEnd = (o: Order) => new Date(new Date(o.created_at).getTime() + d.trial_days * 86400_000)
  return (
    <div className="adm-detail">
      <dl className="adm-facts">
        <div>
          <dt>Zapłacił</dt>
          <dd>{d.shop.paid ? zl(d.shop.paid) : '0 zł'}</dd>
        </div>
        <div>
          <dt>Ostatnie logowanie</dt>
          <dd>{d.last_login ? moment(d.last_login) : '-'}</dd>
        </div>
        <div>
          <dt>Kalendarz Google</dt>
          <dd>{d.user.calendar ? 'połączony na stałe' : 'nie'}</dd>
        </div>
        <div>
          <dt>Przestrzenie</dt>
          <dd>
            {d.spaces.owned} własnych · {d.spaces.joined} jako członek
          </dd>
        </div>
        <div>
          <dt>Notatki głosowe</dt>
          <dd>{d.voice.total ? `${d.voice.total} · ostatnio ${day(d.voice.last)}` : '-'}</dd>
        </div>
      </dl>

      <h3>Zakupy</h3>
      {d.orders.length === 0 && <p className="adm-muted">Brak zamówień przypisanych do tego konta.</p>}
      <ul className="adm-list">
        {d.orders.map((o) => (
          <li key={o.id}>
            <span className="adm-when">{moment(o.created_at)}</span>
            <span>
              <strong>{o.product}</strong>
              {o.upsell && <span className="adm-pill is-on">+ wideo</span>}
              {o.trial && (
                <span className="adm-pill">
                  trial do {trialEnd(o).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' })}
                  {trialEnd(o).getTime() < Date.now() ? ' (minął)' : ''}
                </span>
              )}
              <br />
              <span className="adm-muted">
                {o.paid ? `opłacone ${zl(o.amount)}` : 'nieopłacone (porzucony koszyk)'}
                {MODE[o.mode] ? ` · ${MODE[o.mode]}` : ''}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <h3>Historia</h3>
      {d.events.length === 0 && <p className="adm-muted">Brak zdarzeń powiązanych z tym kontem.</p>}
      <ul className="adm-list">
        {d.events.map((e, i) => (
          <li key={i} className={KEY_EVENTS.includes(e.name) ? 'is-key' : ''}>
            <span className="adm-when">{moment(e.at)}</span>
            <span>
              {EVENT[e.name] ?? e.name}
              {Object.keys(e.props).length > 0 && (
                <span className="adm-muted">
                  {' · '}
                  {Object.entries(e.props)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(', ')}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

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
  const [open, setOpen] = useState<string | null>(null)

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
        <a href="/" className="adm-brand" aria-label="Planline - wróć do aplikacji">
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
            <p className="adm-muted">Klucze są szyfrowane w bazie i nigdy nie wracają do przeglądarki - widać tylko cztery ostatnie znaki.</p>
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
                {users.length} kont · {active} aktywnych w ostatnich 7 dniach · wpłaty {zl(users.reduce((n, u) => n + u.shop.paid, 0))}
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
                    <th>Zakupy</th>
                    <th className="num">Zadania</th>
                    <th className="num">Pliki</th>
                    <th>Głos</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((u) => (
                    <Fragment key={u.id}>
                      <tr className={`adm-row${open === u.id ? ' is-open' : ''}`} onClick={() => setOpen(open === u.id ? null : u.id)}>
                        <td>
                          <button className="adm-user" aria-expanded={open === u.id}>
                            <strong>{u.name}</strong>
                            {u.admin && <span className="adm-pill is-on">admin</span>}
                            <br />
                            <span className="adm-muted">{u.email}</span>
                          </button>
                        </td>
                        <td>{day(u.created_at)}</td>
                        <td>{day(u.plan_at)}</td>
                        <td>
                          <Badges shop={u.shop} />
                        </td>
                        <td className="num">{u.tasks}</td>
                        <td className="num">{size(u.files_size)}</td>
                        <td>{day(u.voice_at)}</td>
                      </tr>
                      {open === u.id && (
                        <tr className="adm-detail-row">
                          <td colSpan={7}>
                            <UserDetail id={u.id} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                  {!shown.length && (
                    <tr>
                      <td colSpan={7} className="adm-muted">
                        Brak wyników.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <IconsCard />
        </>
      )}
    </div>
  )
}

/** Słowa, które pochodzą z angielskiego (część z nich jest też w potocznej polszczyźnie). */
const ENGLISH = new Set(
  'gym crossfit fitness jogging run bike swim yoga stretching pilates squash padel market shopping lunch coffee call mail email newsletter hotel book gift barber manicure netflix post blog deploy bug commit webinar pitch demo'.split(' '),
)
const lang = (word: string) => (ENGLISH.has(word.replace(/\*$/, '')) ? 'en' : 'pl')
const shown = (word: string) => (word.endsWith('*') ? `${word.slice(0, -1)}…` : word)

/** Ściąga: jakie ikony dostają zadania i na jakie słowa w tytule reagują. */
function IconsCard() {
  return (
    <section className="adm-card">
      <h2>Ikony zadań</h2>
      <p className="adm-muted">
        {TASK_ICONS.length} ikon dobieranych po słowach w tytule zadania. Wielkość liter i polskie znaki nie mają znaczenia („siłownia” = „silownia”). Wielokropek oznacza dowolną końcówkę
        (np. „trening…” łapie „treningu”, „treningowy”), a słowo bez niego musi wystąpić dokładnie. Gdy w tytule pasuje kilka słów, wygrywa pierwsze.
      </p>
      <div className="adm-table">
        <table className="adm-icons">
          <thead>
            <tr>
              <th>Ikona</th>
              <th>Sytuacja</th>
              <th>Słowa po polsku</th>
              <th>Słowa po angielsku</th>
            </tr>
          </thead>
          <tbody>
            {TASK_ICONS.map((i) => {
              const pl = i.words.filter((w) => lang(w) === 'pl')
              const en = i.words.filter((w) => lang(w) === 'en')
              return (
                <tr key={i.id}>
                  <td>
                    <TaskIcon icon={i} size={22} />
                  </td>
                  <td>
                    <strong>{i.label}</strong>
                  </td>
                  <td>{pl.map(shown).join(', ') || '-'}</td>
                  <td>{en.map(shown).join(', ') || '-'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
