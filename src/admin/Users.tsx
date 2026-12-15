import { Fragment, useState } from 'react'
import { UserDetail } from './UserDetail'
import { type Stage, type User, Badges, Page, day, isActive, size, zl } from './shared'

export default function Users({ users, stages }: { users: User[]; stages: Stage[] }) {
  const [query, setQuery] = useState('')
  const [stage, setStage] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const needle = query.trim().toLowerCase()
  const shown = users.filter((u) => (!stage || u.stage === stage) && (!needle || u.email.toLowerCase().includes(needle) || u.name.toLowerCase().includes(needle)))
  const label = (id: string) => stages.find((s) => s.id === id)?.label ?? id
  return (
    <Page
      title="Użytkownicy"
      lead={`${users.length} kont · ${users.filter(isActive).length} aktywnych w ostatnich 7 dniach · wpłaty ${zl(users.reduce((n, u) => n + u.shop.paid, 0))}`}
      side={
        <div className="adm-filters">
          <select value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Etap">
            <option value="">Wszystkie etapy</option>
            {stages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Szukaj po nazwie lub e-mailu" aria-label="Szukaj użytkownika" />
        </div>
      }
    >
      <section className="adm-card">
        <div className="adm-table">
          <table>
            <thead>
              <tr>
                <th>Użytkownik</th>
                <th>Etap</th>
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
                    <td>{label(u.stage)}</td>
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
                      <td colSpan={8}>
                        <UserDetail id={u.id} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
              {!shown.length && (
                <tr>
                  <td colSpan={8} className="adm-muted">
                    Brak wyników.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </Page>
  )
}
