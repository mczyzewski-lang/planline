import { useEffect, useState } from 'react'
import { Close, Copy } from '../icons'
import { fetchAds, type PlanAds } from './plan'

/** Czy tę przeglądarkę otworzył administrator (zalogowany właściciel). W trybie deweloperskim zawsze tak. */
export function useAdmin(): boolean {
  const [admin, setAdmin] = useState(import.meta.env.DEV)
  useEffect(() => {
    const token = localStorage.getItem('planline:session')
    if (!token || import.meta.env.DEV) return
    fetch('/api/admin/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setAdmin(d?.admin === true))
      .catch(() => {})
  }, [])
  return admin
}

function CopyBtn({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      className="ads-copy"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true)
          setTimeout(() => setDone(false), 1400)
        })
      }}
      aria-label="Kopiuj"
      title="Kopiuj"
    >
      {done ? 'Skopiowano' : <Copy width={15} height={15} />}
    </button>
  )
}

/** Przypinka dla administratora: treści reklam i hooki do tego planu oraz skrót do podglądu zadań. */
export function AdsPin({ id, demoHref, landingHref }: { id: string; demoHref?: string; landingHref?: string }) {
  const [open, setOpen] = useState(false)
  const [ads, setAds] = useState<PlanAds | null>(null)
  const [tab, setTab] = useState<'hooks' | 'ads' | 'video'>('hooks')
  useEffect(() => {
    if (open && !ads) void fetchAds(id).then(setAds)
  }, [open])
  if (!open)
    return (
      <button className="ads-pin" onClick={() => setOpen(true)}>
        Reklamy
      </button>
    )
  return (
    <aside className="ads-panel" aria-label="Treści reklam do planu">
      <header>
        <strong>Reklamy do planu</strong>
        <span className="ads-only">widzisz to tylko ty</span>
        <button className="ads-close" onClick={() => setOpen(false)} aria-label="Zamknij">
          <Close width={18} height={18} />
        </button>
      </header>
      <nav className="ads-tabs">
        {(['hooks', 'ads', 'video'] as const).map((k) => (
          <button key={k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>
            {k === 'hooks' ? 'Hooki' : k === 'ads' ? 'Reklamy' : 'Wideo'}
          </button>
        ))}
        {demoHref && <a href={demoHref}>Podgląd zadań</a>}
        {landingHref && <a href={landingHref}>Strona planu</a>}
      </nav>
      <div className="ads-body">
        {!ads ? (
          <p className="ads-muted">Wczytuję…</p>
        ) : tab === 'hooks' ? (
          <>
            <p className="ads-muted">
              <b>Do kogo:</b> {ads.audience}
            </p>
            <ul className="ads-hooks">
              {ads.hooks.map((h) => (
                <li key={h.text}>
                  <small>{h.angle}</small>
                  <p>{h.text}</p>
                  <CopyBtn text={h.text} />
                </li>
              ))}
            </ul>
          </>
        ) : tab === 'ads' ? (
          ads.ads.map((a) => (
            <article key={a.headline} className="ads-ad">
              <small>{a.angle}</small>
              <p className="ads-primary">{a.primary}</p>
              <dl>
                <dt>Nagłówek</dt>
                <dd>{a.headline}</dd>
                <dt>Opis</dt>
                <dd>{a.description}</dd>
                <dt>Przycisk</dt>
                <dd>{a.cta}</dd>
              </dl>
              <CopyBtn text={`${a.primary}\n\nNagłówek: ${a.headline}\nOpis: ${a.description}\nPrzycisk: ${a.cta}`} />
            </article>
          ))
        ) : (
          <ol className="ads-video">
            {ads.video.map((v, i) => (
              <li key={i}>
                <p>{v.shot}</p>
                {v.line && <q>{v.line}</q>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  )
}
