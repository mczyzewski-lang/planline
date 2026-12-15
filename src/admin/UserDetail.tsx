import { useEffect, useState } from 'react'
import { api } from '../social'
import { type Detail, type Order, EVENT, KEY_EVENTS, MODE, day, moment, zl } from './shared'

export function UserDetail({ id }: { id: string }) {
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

