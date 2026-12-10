import { useState } from 'react'
import { signIn } from '../auth'
import { addDays, dayMonth, type ISODate } from '../dates'
import { Check, Plus, Share } from '../icons'
import { useStore } from '../store'
import { addDoersTask, closeSummary, shareProgress } from './challenge'
import { DOERS, TOTAL, progress } from './core'

/** Postęp wyzwania nad planem. Zadania zostają na zwykłej liście — tu są tylko liczby i szybkie dodawanie. */
export function DoersCard({ now, onDay, toast }: { now: ISODate; onDay: (d: ISODate) => void; toast: (msg: string) => void }) {
  const { tasks, settings } = useStore()
  const [text, setText] = useState('')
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
          <span>7 Days of Doing</span>
        </header>
        <h3>{p.complete ? 'Miało być zrobione. I jest.' : p.total ? '7 dni za Tobą.' : 'Tydzień minął. Lista czeka.'}</h3>
        <p className="doers-sum">
          <b>
            {p.total}/{TOTAL}
          </b>{' '}
          zadań zrobionych · <b>{p.activeDays}/7</b> dni z działaniem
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

  const day = p.state === 'before' ? e.start : now
  const slot = p.days.find((d) => d.date === day)!
  const free = DOERS.perDay - slot.planned
  return (
    <section className="doers-card" aria-label="Wyzwanie DOERS">
      <header>
        <strong>DOERS.</strong>
        <span>{p.state === 'before' ? `Start ${e.start === addDays(now, 1) ? 'jutro' : dayMonth(e.start)}` : `Dzień ${p.day} z ${DOERS.days}`}</span>
        <b>
          {p.total}/{TOTAL}
        </b>
        {DOERS.share && p.total > 0 && (
          <button className="doers-share" onClick={share} aria-label="Udostępnij postęp" title="Udostępnij postęp">
            <Share width={16} height={16} />
          </button>
        )}
      </header>
      <Days p={p} now={now} onDay={onDay} />
      <p className="doers-today">
        {p.state === 'before' ? 'Twoje 3 na pierwszy dzień' : 'Twoje 3 na dziś'}
        <b>
          {p.state === 'before' ? slot.planned : slot.done}/{DOERS.perDay}
        </b>
      </p>
      {free > 0 ? (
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
            placeholder={free === DOERS.perDay ? 'Pierwsza ważna rzecz' : free === 1 ? 'Jeszcze jedna ważna rzecz' : 'Kolejna ważna rzecz'}
            aria-label="Dodaj zadanie wyzwania"
            maxLength={200}
            enterKeyHint="done"
          />
        </form>
      ) : (
        slot.done >= DOERS.perDay && <p className="doers-note">Trzy z trzech. Reszta dnia jest Twoja.</p>
      )}
      {!settings.user && (
        <button className="doers-save" onClick={() => signIn().catch((err) => toast((err as Error).message))}>
          Zaloguj się przez Google, żeby nie stracić postępu
        </button>
      )}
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
          title={`${dayMonth(d.date)} · ${d.done}/${DOERS.perDay}`}
        >
          {d.done >= DOERS.perDay ? <Check width={14} height={14} /> : d.n}
          <i style={{ ['--f' as string]: d.done / DOERS.perDay }} />
        </button>
      ))}
    </div>
  )
}
