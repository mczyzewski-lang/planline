import { type Stage, type User, Page, isActive, isNew, zl } from './shared'

export default function Overview({ users, stages }: { users: User[]; stages: Stage[] }) {
  const paid = users.reduce((n, u) => n + u.shop.paid, 0)
  const tiles = [
    { label: 'Konta', value: users.length },
    { label: 'Nowe w 7 dni', value: users.filter(isNew).length },
    { label: 'Aktywne w 7 dni', value: users.filter(isActive).length, hint: 'zmiana w planie w ostatnim tygodniu' },
    { label: 'Wpłaty', value: zl(paid), hint: 'tylko prawdziwe płatności' },
  ]
  const reached = stages.map((s) => users.filter((u) => u.reached.includes(s.id)).length)
  const top = Math.max(1, reached[0] ?? 1)
  return (
    <Page title="Przegląd" lead="Stan kont i droga od rejestracji do zakupu.">
      <div className="adm-tiles">
        {tiles.map((t) => (
          <div className="adm-tile" key={t.label}>
            <span>{t.label}</span>
            <strong>{t.value}</strong>
            {t.hint && <small>{t.hint}</small>}
          </div>
        ))}
      </div>
      <section className="adm-card">
        <h2>Lejek</h2>
        <p className="adm-muted">Ile kont doszło co najmniej do danego etapu. Procent liczony od poprzedniego etapu.</p>
        <ol className="adm-funnel">
          {stages.map((s, i) => (
            <li key={s.id}>
              <div className="adm-funnel-label">
                <strong>{s.label}</strong>
                <span className="adm-muted">{s.hint}</span>
              </div>
              <div className="adm-funnel-bar">
                <i style={{ width: `${Math.max(reached[i] ? 2 : 0, (reached[i] / top) * 100)}%` }} />
              </div>
              <div className="adm-funnel-num">
                <strong>{reached[i]}</strong>
                {i > 0 && <span className="adm-muted">{reached[i - 1] ? `${Math.round((reached[i] / reached[i - 1]) * 100)}%` : '-'}</span>}
              </div>
            </li>
          ))}
        </ol>
        <a className="adm-link" href="#pipeline">
          Zobacz osoby na każdym etapie
        </a>
      </section>
    </Page>
  )
}
