import { useState } from 'react'
import { toggleDone } from '../actions'
import { signIn } from '../auth'
import { addDays, dayMonth, type ISODate } from '../dates'
import { Check, Plus, Share } from '../icons'
import { sortTasks, useStore } from '../store'
import { addDoersTask, closeSummary, shareProgress, toggleDoers } from './challenge'
import { DOERS, TOTAL, progress } from './core'

/**
 * Wyzwanie nad planem: trzy najważniejsze zadania dnia, które można tu wpisać i odhaczyć.
 * To te same zadania co na liście poniżej — karta tylko je wyróżnia i liczy wynik.
 */
export function DoersCard({ now, onDay, onOpen, toast }: { now: ISODate; onDay: (d: ISODate) => void; onOpen: (id: string) => void; toast: (msg: string) => void }) {
  const { tasks, settings } = useStore()
  const [text, setText] = useState('')
  const [help, setHelp] = useState(false)
  const e = settings.doers
  if (!e || e.closed) return null
  const p = progress(tasks, e, now)
  const share = async () => {
    const r = await shareProgress(p)
    if (r === 'copied') toast('Wynik skopiowany — wklej go, gdzie chcesz.')
    if (r === 'failed') toast('Nie udało się udostępnić wyniku.')
  }

  if (p.state === 'ended')
    return (
      <section className="doers-card doers-card--end" aria-label="Podsumowanie wyzwania DOERS">
        <header>
          <strong>DOERS.</strong>
          <span>Wyzwanie 7 dni — koniec</span>
        </header>
        <h3>{p.complete ? 'Miało być zrobione. I jest.' : p.total ? '7 dni za Tobą.' : 'Tydzień minął. Lista czeka.'}</h3>
        <p className="doers-sum">
          <b>
            {p.total}/{TOTAL}
          </b>{' '}
          ważnych zadań zrobionych · <b>{p.activeDays}/7</b> dni z działaniem
        </p>
        <Days p={p} now={now} onDay={onDay} />
        <p className="doers-note">Co z tego tygodnia chcesz robić dalej? Twoje zadania zostają w planie.</p>
        <div className="doers-actions">
          <button className="doers-go" onClick={closeSummary}>
            Działam dalej
          </button>
          {DOERS.share && p.total > 0 && (
            <button className="doers-ghost" onClick={share}>
              <Share width={16} height={16} /> Udostępnij wynik
            </button>
          )}
        </div>
      </section>
    )

  const before = p.state === 'before'
  const day = before ? e.start : now
  const slot = p.days.find((d) => d.date === day)!
  const mine = sortTasks(tasks.filter((t) => t.doers && t.date === day)).slice(0, DOERS.perDay)
  const free = DOERS.perDay - mine.length
  // zadania, które już są w planie tego dnia — jedno kliknięcie i liczą się do wyzwania
  const picks = free > 0 ? sortTasks(tasks.filter((t) => !t.doers && !t.done && t.date === day && t.kind === 'task')).slice(0, 4) : []
  const fresh = p.total === 0 && mine.length === 0
  const dayLabel = before ? (e.start === addDays(now, 1) ? 'jutro' : dayMonth(e.start)) : 'dziś'

  return (
    <section className="doers-card" aria-label="Wyzwanie DOERS">
      <div className="doers-left">
        <header>
          <strong>DOERS.</strong>
          <span>{before ? `Wyzwanie 7 dni · start ${dayLabel}` : `Wyzwanie 7 dni · dzień ${p.day}`}</span>
          <b title="Zrobione ważne zadania z 21">
            {p.total}/{TOTAL}
          </b>
        </header>
        <Days p={p} now={now} onDay={onDay} />
        <p className="doers-how">
          {fresh ? (
            <>
              <b>Jak to działa:</b> codziennie wybierasz 3 najważniejsze zadania i je odhaczasz. Każde odhaczone to +1 do wyniku. Cel: 21 w 7 dni.
            </>
          ) : slot.done >= DOERS.perDay ? (
            'Trzy z trzech. Reszta dnia jest Twoja — jutro kolejne trzy.'
          ) : (
            `Do końca dnia: ${DOERS.perDay - slot.done} z 3. Opuszczony dzień niczego nie zeruje.`
          )}
        </p>
        <div className="doers-links">
          <button onClick={() => setHelp(!help)} aria-expanded={help}>
            Zasady
          </button>
          {DOERS.share && p.total > 0 && <button onClick={share}>Udostępnij wynik</button>}
          {!settings.user && <button onClick={() => signIn().catch((err) => toast((err as Error).message))}>Zaloguj się, żeby nie stracić postępu</button>}
        </div>
        {help && (
          <div className="doers-help">
            <ol>
              <li>Każdego dnia przez 7 dni wybierasz 3 zadania, które naprawdę coś zmienią.</li>
              <li>Odhaczasz je — tutaj albo na liście poniżej. To te same zadania (mają znaczek „D.”).</li>
              <li>Liczy się najwyżej 3 dziennie, razem 21. Reszta planu działa jak zawsze.</li>
              <li>Opuszczony dzień nie kasuje wyniku. Po 7 dniach zobaczysz podsumowanie.</li>
            </ol>
            <button
              onClick={() => {
                closeSummary()
                toast('Wyzwanie zakończone. Zadania zostały w planie.')
              }}
            >
              Zrezygnuj z wyzwania
            </button>
          </div>
        )}
      </div>

      <div className="doers-right">
        <p className="doers-today">
          {before ? `Twoje 3 najważniejsze na ${dayLabel}` : 'Twoje 3 najważniejsze na dziś'}
          <b>
            {before ? mine.length : slot.done}/{DOERS.perDay}
          </b>
        </p>
        <ul className="doers-list">
          {mine.map((t) => (
            <li key={t.id} className={t.done ? 'is-done' : ''}>
              <button
                className="doers-check"
                role="checkbox"
                aria-checked={t.done}
                aria-label={t.done ? `Cofnij: ${t.title}` : `Zrobione: ${t.title}`}
                onClick={(ev) => toggleDone(t, ev.currentTarget)}
              >
                {t.done && <Check width={15} height={15} />}
              </button>
              <button className="doers-title" onClick={() => onOpen(t.id)}>
                {t.title}
              </button>
            </li>
          ))}
          {free > 0 && (
            <li>
              <form
                className="doers-add"
                onSubmit={(ev) => {
                  ev.preventDefault()
                  if (addDoersTask(text, day)) setText('')
                }}
              >
                <Plus width={16} height={16} />
                <input
                  value={text}
                  onChange={(ev) => setText(ev.target.value)}
                  placeholder={mine.length === 0 ? 'Wpisz pierwsze ważne zadanie i naciśnij Enter' : `Wpisz ${mine.length === 1 ? 'drugie' : 'trzecie'} ważne zadanie`}
                  aria-label="Dodaj zadanie wyzwania"
                  maxLength={200}
                  enterKeyHint="done"
                />
              </form>
            </li>
          )}
        </ul>
        {picks.length > 0 && (
          <div className="doers-picks">
            <span>albo wybierz z planu:</span>
            {picks.map((t) => (
              <button key={t.id} onClick={() => toggleDoers(t.id)} title="Licz to zadanie do wyzwania">
                <Plus width={12} height={12} /> {t.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function Days({ p, now, onDay }: { p: ReturnType<typeof progress>; now: ISODate; onDay: (d: ISODate) => void }) {
  return (
    <div className="doers-days">
      {p.days.map((d) => (
        <button
          key={d.n}
          className={`${d.done >= DOERS.perDay ? 'is-full' : d.done ? 'is-part' : ''} ${d.date === now ? 'is-today' : ''}`}
          onClick={() => onDay(d.date)}
          aria-label={`Dzień ${d.n}: ${d.done} z ${DOERS.perDay}`}
          title={`Dzień ${d.n} · ${dayMonth(d.date)} · ${d.done}/${DOERS.perDay}`}
        >
          <small>dzień</small>
          {d.done >= DOERS.perDay ? <Check width={14} height={14} /> : d.n}
          <i style={{ ['--f' as string]: d.done / DOERS.perDay }} />
        </button>
      ))}
    </div>
  )
}
