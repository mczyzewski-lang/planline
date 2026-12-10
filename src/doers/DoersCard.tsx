import { useEffect, useState } from 'react'
import { toggleDone } from '../actions'
import { signIn } from '../auth'
import { addDays, dayMonth, weekStart, weekdayShort, type ISODate } from '../dates'
import { Check, ChevRight, Close, Plus, Share, Star } from '../icons'
import { useStore } from '../store'
import { addDoersTask, closeSummary, shareProgress, toggleDoers } from './challenge'
import { DOERS, TOTAL, progress } from './core'

type Props = { now: ISODate; onOpen: (id: string) => void; onGoal: () => void; toast: (msg: string) => void }

/**
 * Wyzwanie w planie: cienki pasek z wynikiem, a szczegóły (cel, trzy kluczowe zadania, zasady) w oknie po kliknięciu.
 * Plan zostaje na pierwszym miejscu — wyzwanie nie zabiera mu ekranu.
 */
export function DoersCard({ now, onOpen, onGoal, toast }: Props) {
  const { tasks, settings } = useStore()
  const [open, setOpen] = useState(false)
  const e = settings.doers
  const shown = !!e && !e.closed
  useEffect(() => {
    if (!open) return
    const onKey = (ev: KeyboardEvent) => ev.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  if (!e || !shown) return null
  const p = progress(tasks, e, now)
  const next = tasks.filter((t) => t.doers && !t.done && t.date && t.date >= e.start && t.date <= addDays(e.start, DOERS.days - 1)).sort((a, b) => a.date!.localeCompare(b.date!))[0]
  const note =
    p.state === 'ended' ? 'Zobacz podsumowanie' : p.planned === 0 ? 'Wpisz 3 kluczowe zadania' : p.complete ? 'Trzy z trzech' : next ? `Następny krok: ${next.title}` : 'Dopisz kolejne zadanie'
  const close = () => setOpen(false)
  return (
    <>
      <button className="doers-bar" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <strong>DOERS.</strong>
        <span className="doers-bar-day">{p.state === 'ended' ? 'koniec wyzwania' : p.state === 'before' ? 'start wkrótce' : `dzień ${p.day} z ${DOERS.days}`}</span>
        <span className="doers-bar-dots" aria-hidden="true">
          {Array.from({ length: TOTAL }, (_, i) => (
            <i key={i} className={i < p.total ? 'is-done' : ''} />
          ))}
        </span>
        <b>
          {p.total}/{TOTAL}
        </b>
        <span className="doers-bar-note">{note}</span>
        <ChevRight width={16} height={16} />
      </button>
      {open && (
        <div className="sheet-backdrop" onClick={close}>
          <div className="doers-pop" role="dialog" aria-modal="true" aria-label="Wyzwanie DOERS" onClick={(ev) => ev.stopPropagation()}>
            <button className="doers-close" onClick={close} aria-label="Zamknij">
              <Close />
            </button>
            <Panel
              now={now}
              toast={toast}
              onOpen={(id) => {
                close()
                onOpen(id)
              }}
              onGoal={() => {
                close()
                onGoal()
              }}
            />
          </div>
        </div>
      )}
    </>
  )
}

function Panel({ now, onOpen, onGoal, toast }: Props) {
  const { tasks, settings } = useStore()
  const [text, setText] = useState('')
  const [help, setHelp] = useState(false)
  const e = settings.doers
  if (!e || e.closed) return null
  const p = progress(tasks, e, now)
  const last = addDays(e.start, DOERS.days - 1)
  const within = (d: ISODate | null) => !!d && d >= e.start && d <= last
  const keys = tasks
    .filter((t) => t.doers && within(t.date))
    .sort((a, b) => a.date!.localeCompare(b.date!) || a.order - b.order)
    .slice(0, TOTAL)
  const goal = settings.mainGoal?.text
  const week = settings.weekGoals[weekStart(e.start > now ? e.start : now)] ?? settings.weekGoals[weekStart(e.start)]
  const dayOf = (d: ISODate) => (d === now ? 'dziś' : d === addDays(now, 1) ? 'jutro' : d === addDays(now, -1) ? 'wczoraj' : weekdayShort(d))
  const share = async () => {
    const r = await shareProgress(p)
    if (r === 'copied') toast('Wynik skopiowany — wklej go, gdzie chcesz.')
    if (r === 'failed') toast('Nie udało się udostępnić wyniku.')
  }
  const list = (
    <ul className="doers-list">
      {keys.map((t) => (
        <li key={t.id} className={t.done ? 'is-done' : ''}>
          <button className="doers-check" role="checkbox" aria-checked={t.done} aria-label={t.done ? `Cofnij: ${t.title}` : `Zrobione: ${t.title}`} onClick={(ev) => toggleDone(t, ev.currentTarget)}>
            {t.done && <Check width={15} height={15} />}
          </button>
          <button className="doers-title" onClick={() => onOpen(t.id)}>
            {t.title}
          </button>
          <em className={!t.done && t.date! < now ? 'is-late' : ''}>{dayOf(t.date!)}</em>
        </li>
      ))}
    </ul>
  )

  if (p.state === 'ended')
    return (
      <section className="doers-card doers-card--end" aria-label="Podsumowanie wyzwania DOERS">
        <header>
          <strong>DOERS.</strong>
          <span>Wyzwanie 7 dni — koniec</span>
        </header>
        <h3>{p.complete ? 'Miało być zrobione. I jest.' : p.total ? '7 dni za Tobą.' : 'Tydzień minął. Plan czeka.'}</h3>
        <p className="doers-sum">
          <b>
            {p.total}/{TOTAL}
          </b>{' '}
          kluczowych zadań zrobionych{goal ? ` · cel: ${goal}` : ''}
        </p>
        {list}
        <p className="doers-note">Co z tego tygodnia przenosisz na następny? Niezrobione zadania zostają w planie, a kolejne trzy wybierzesz w „North Star”.</p>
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
  const free = TOTAL - keys.length
  // zadania, które już leżą w tygodniu wyzwania — jedno kliknięcie i stają się kluczowe
  const picks = free > 0 ? tasks.filter((t) => !t.doers && !t.done && within(t.date) && t.kind === 'task').slice(0, 4) : []
  const next = keys.find((t) => !t.done)

  return (
    <section className="doers-card" aria-label="Wyzwanie DOERS">
      <div className="doers-left">
        <header>
          <strong>DOERS.</strong>
          <span>{before ? `Wyzwanie 7 dni · start ${e.start === addDays(now, 1) ? 'jutro' : dayMonth(e.start)}` : `Wyzwanie 7 dni · dzień ${p.day} z ${DOERS.days}`}</span>
        </header>
        <div className="doers-track" aria-hidden="true">
          {p.days.map((d) => (
            <i key={d.n} className={`${d.date < now ? 'is-past' : ''} ${d.date === now ? 'is-today' : ''}`} />
          ))}
        </div>
        <button className="doers-goal" onClick={onGoal} title="Zmień główny cel">
          <small>
            <Star filled width={13} height={13} /> Cel
          </small>
          <strong>{goal || 'Nazwij swój cel'}</strong>
          {week && <span>Za 7 dni: {week}</span>}
        </button>
        <p className="doers-how">
          {keys.length === 0 ? (
            <>
              <b>Jak to działa:</b> pod celem wpisujesz 3 kluczowe zadania na ten tydzień — te, bez których cel nie ruszy. Potem zostaje je zrobić.
            </>
          ) : p.complete ? (
            'Trzy z trzech. Ten tydzień ruszył Twój cel z miejsca.'
          ) : next ? (
            <>
              <b>Następny krok:</b> {next.title} ({dayOf(next.date!)}).
            </>
          ) : (
            'Wszystko, co zaplanowane, jest zrobione. Dopisz kolejne kluczowe zadanie.'
          )}
        </p>
        <div className="doers-links">
          <button onClick={() => setHelp(!help)} aria-expanded={help}>
            Zasady
          </button>
          {DOERS.share && p.total > 0 && <button onClick={share}>Udostępnij wynik</button>}
          {!settings.user && <button onClick={() => signIn().catch((err) => toast((err as Error).message))}>Zaloguj się, żeby nie stracić planu</button>}
        </div>
        {help && (
          <div className="doers-help">
            <ol>
              <li>Jeden cel — widzisz go tutaj i w wierszu North Star.</li>
              <li>Najwyżej 3 kluczowe zadania na 7 dni. To zwykłe zadania z planu poniżej, z gwiazdką i znaczkiem „D.”.</li>
              <li>Odhaczasz je tutaj albo w planie. Dzień możesz zmienić, przeciągając zadanie.</li>
              <li>Po 7 dniach zobaczysz podsumowanie: ile z trzech jest zrobione. Nic się nie kasuje.</li>
            </ol>
            <button
              onClick={() => {
                closeSummary()
                toast('Wyzwanie zakończone. Cel i zadania zostały w planie.')
              }}
            >
              Zrezygnuj z wyzwania
            </button>
          </div>
        )}
      </div>

      <div className="doers-right">
        <p className="doers-today">
          3 kluczowe zadania tygodnia
          <b>
            {p.total}/{TOTAL}
          </b>
        </p>
        {list}
        {free > 0 && (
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
              placeholder={keys.length === 0 ? 'Wpisz pierwsze kluczowe zadanie i naciśnij Enter' : `Wpisz ${keys.length === 1 ? 'drugie' : 'trzecie'} kluczowe zadanie`}
              aria-label="Dodaj kluczowe zadanie"
              maxLength={200}
              enterKeyHint="done"
            />
          </form>
        )}
        {picks.length > 0 && (
          <div className="doers-picks">
            <span>albo wybierz z planu:</span>
            {picks.map((t) => (
              <button key={t.id} onClick={() => toggleDoers(t.id)} title="Ustaw jako kluczowe zadanie wyzwania">
                <Plus width={12} height={12} /> {t.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
