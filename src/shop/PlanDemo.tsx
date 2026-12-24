import { useEffect, useState } from 'react'
import { ChevLeft, ChevRight, Star } from '../icons'
import { AdsPin } from './AdsPin'
import { weeksWord, type Plan, type PlanEntry, type PlanTask } from './plan'

/** /<plan>/demo: cały plan tydzień po tygodniu, z opisami zadań. Tylko dla administratora. */
export function PlanDemo({ entry, plan, admin }: { entry: PlanEntry; plan: Plan | null; admin: boolean }) {
  const [week, setWeek] = useState(() => Math.max(0, Math.min(entry.weeks - 1, (Number(location.hash.slice(1)) || 1) - 1)))
  const [all, setAll] = useState(false)
  useEffect(() => {
    history.replaceState(null, '', `${location.pathname}#${week + 1}`)
    document.querySelector('.shop')?.scrollTo(0, 0)
  }, [week])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setWeek((w) => Math.max(0, w - 1))
      if (e.key === 'ArrowRight') setWeek((w) => Math.min(entry.weeks - 1, w + 1))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  if (!admin)
    return (
      <div className="shop">
        <main className="shop-main shop-center">
          <h1>Podgląd planu jest tylko dla administratora</h1>
          <p>Zaloguj się w Planline na konto administratora w tej przeglądarce i odśwież stronę.</p>
          <a className="shop-cta" href={entry.path}>
            Przejdź do strony planu
          </a>
        </main>
      </div>
    )
  if (!plan)
    return (
      <div className="shop">
        <main className="shop-main shop-center">
          <p>Wczytuję plan…</p>
        </main>
      </div>
    )

  // do którego etapu należy tydzień
  const phaseOf = (w: number) => {
    let end = 0
    for (const p of plan.phases) if (w < (end += p.weeks)) return p.name
    return ''
  }
  const shown = all ? plan.weeks.map((_, i) => i) : [week]
  return (
    <div className="shop">
      <main className="shop-main demo">
        <header className="shop-hero">
          <p className="shop-kicker">Podgląd planu · tylko dla ciebie</p>
          <h1>
            {entry.head} <em>{entry.em}</em>
          </h1>
          <p className="shop-lead">
            {weeksWord(entry.weeks)}, {entry.tasks} zadań, w tym {entry.weeks} North Star. Cel: {plan.goal}.
          </p>
          <p className="demo-links">
            <a href={entry.path}>Strona sprzedażowa</a>
            <a href="./plany">Wszystkie plany</a>
            <button onClick={() => setAll((v) => !v)}>{all ? 'Pokaż po jednym tygodniu' : 'Pokaż wszystkie tygodnie'}</button>
          </p>
        </header>

        {!all && (
          <nav className="demo-weeks" aria-label="Tygodnie">
            {plan.weeks.map((_, i) => (
              <button key={i} className={i === week ? 'is-on' : ''} onClick={() => setWeek(i)} aria-label={`Tydzień ${i + 1}`}>
                {i + 1}
              </button>
            ))}
          </nav>
        )}

        {shown.map((i) => (
          <section key={i} className="shop-section demo-week">
            <p className="shop-kicker">
              {phaseOf(i)} · tydzień {i + 1} z {plan.weeks.length}
            </p>
            <h2>{plan.weeks[i].name}</h2>
            <ul className="shop-peek">
              {plan.weeks[i].tasks.map((task) => (
                <li key={task.t} className={task.star ? 'is-star' : ''}>
                  <span className="shop-peek-mark" aria-hidden="true">
                    {task.star ? <Star filled width={15} height={15} /> : null}
                  </span>
                  <span>
                    {task.star && <small>North Star tygodnia</small>}
                    <strong>{task.t}</strong>
                    <p>{task.d}</p>
                    <TaskExtras task={task} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {!all && (
          <div className="demo-nav">
            <button className="shop-cta shop-cta--ghost" onClick={() => setWeek(week - 1)} disabled={week === 0}>
              <ChevLeft width={18} height={18} /> Poprzedni
            </button>
            <button className="shop-cta" onClick={() => setWeek(week + 1)} disabled={week === plan.weeks.length - 1}>
              Następny tydzień <ChevRight width={18} height={18} />
            </button>
          </div>
        )}
      </main>
      <AdsPin id={entry.id} landingHref={entry.path} />
    </div>
  )
}

/** Kroki i gotowiec zadania - to samo, co klient zobaczy w zadaniu po zakupie. */
export function TaskExtras({ task }: { task: PlanTask }) {
  if (!task.steps?.length && !task.tpl) return null
  return (
    <>
      {task.steps && task.steps.length > 0 && (
        <ol className="shop-steps">
          {task.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
      {task.tpl && (
        <details className="shop-tpl">
          <summary>Gotowiec do skopiowania</summary>
          <pre>{task.tpl}</pre>
        </details>
      )}
    </>
  )
}
