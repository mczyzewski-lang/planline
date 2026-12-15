import { useState } from 'react'
import { api } from '../social'
import { TASK_ICONS, TaskIcon } from '../taskIcons'
import { type Key, Page, day } from './shared'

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
      <p className="adm-muted">
        {TASK_ICONS.length} ikon dobieranych po słowach w tytule zadania. Wielkość liter i polskie znaki nie mają znaczenia („siłownia” = „silownia”). Wielokropek oznacza dowolną końcówkę
        (np. „trening…” łapie „treningu”, „treningowy”), a słowo bez niego musi wystąpić dokładnie. Gdy w tytule pasuje kilka słów, wygrywa pierwsze - z wyjątkiem ogólnych słów lekarza, które ustępują konkretniejszym.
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

export function KeysPage({ keys, reload }: { keys: Key[]; reload: () => void }) {
  return (
    <Page title="Klucze API" lead="Klucze są szyfrowane w bazie i nigdy nie wracają do przeglądarki - widać tylko cztery ostatnie znaki.">
      <section className="adm-card">
        <ul className="adm-keys">
          {keys.map((k) => (
            <KeyRow key={k.name} k={k} onChanged={reload} />
          ))}
        </ul>
      </section>
    </Page>
  )
}

export function IconsPage() {
  return (
    <Page title="Ikony zadań" lead="Słowa w tytule zadania, po których Planline sam dobiera ikonę.">
      <IconsCard />
    </Page>
  )
}
