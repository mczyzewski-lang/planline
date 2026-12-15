import { useState } from 'react'
import { UserDetail } from './UserDetail'
import { type Stage, type User, Page, ago, isActive, zl } from './shared'

const LIMIT = 30

export default function Pipeline({ users, stages }: { users: User[]; stages: Stage[] }) {
  const [open, setOpen] = useState<User | null>(null)
  const [all, setAll] = useState<Record<string, boolean>>({})
  return (
    <Page title="Pipeline" lead="Każde konto stoi na jednym etapie - najdalszym, do którego doszło. Kliknij osobę, żeby zobaczyć jej historię.">
      <div className="adm-pipe">
        {stages.map((s) => {
          const list = users.filter((u) => u.stage === s.id).sort((a, b) => b.stage_since.localeCompare(a.stage_since))
          const shown = all[s.id] ? list : list.slice(0, LIMIT)
          return (
            <section className="adm-col" key={s.id} aria-label={s.label}>
              <header>
                <h2>{s.label}</h2>
                <span className="adm-count">{list.length}</span>
                <p className="adm-muted">{s.hint}</p>
              </header>
              <ul>
                {shown.map((u) => (
                  <li key={u.id}>
                    <button className="adm-lead" onClick={() => setOpen(u)}>
                      <strong>{u.name}</strong>
                      <span className="adm-muted">{u.email}</span>
                      <span className="adm-lead-meta">
                        <span>{ago(u.stage_since)}</span>
                        {u.shop.paid > 0 && <span className="adm-pill is-on">{zl(u.shop.paid)}</span>}
                        {isActive(u) && <span className="adm-pill is-ok">aktywny</span>}
                        {u.shop.test && <span className="adm-pill">test</span>}
                        {u.email_off && <span className="adm-pill">wypisany</span>}
                      </span>
                    </button>
                  </li>
                ))}
                {!list.length && <li className="adm-empty">Nikogo na tym etapie.</li>}
              </ul>
              {list.length > LIMIT && !all[s.id] && (
                <button className="adm-link" onClick={() => setAll({ ...all, [s.id]: true })}>
                  Pokaż pozostałe {list.length - LIMIT}
                </button>
              )}
            </section>
          )
        })}
      </div>
      {open && (
        <div className="adm-drawer-wrap" onClick={() => setOpen(null)}>
          <aside className="adm-drawer" role="dialog" aria-label={`Historia: ${open.name}`} onClick={(e) => e.stopPropagation()}>
            <header>
              <div>
                <h2>{open.name}</h2>
                <p className="adm-muted">{open.email}</p>
              </div>
              <button className="btn btn--ghost" onClick={() => setOpen(null)}>
                Zamknij
              </button>
            </header>
            <UserDetail id={open.id} />
          </aside>
        </div>
      )}
    </Page>
  )
}
