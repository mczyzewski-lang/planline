import { useEffect } from 'react'
import { track } from '../doers/track'
import { useAdmin } from './AdsPin'
import { CATALOG, PLAN_PRICE } from './plan'
import './shop.css'

const CATEGORIES = [...new Set(CATALOG.map((e) => e.category))]
const zl = `${(PLAN_PRICE / 100).toLocaleString('pl-PL')} zł`

/** /plany: wszystkie gotowe plany w jednym miejscu, pogrupowane tematycznie. */
export default function PlansIndex() {
  const admin = useAdmin()
  useEffect(() => track('PlansIndexViewed'), [])
  return (
    <div className="shop">
      <main className="shop-main shop-index">
        <header className="shop-hero">
          <a href="./" aria-label="Planline">
            <img src="./logo-full.svg" alt="" height={28} />
          </a>
          <p className="shop-kicker">Gotowe plany · {CATALOG.length} do wyboru</p>
          <h1>
            Wybierz cel. <em>Plan już jest.</em>
          </h1>
          <p className="shop-lead">
            Każdy plan to zadania rozpisane tydzień po tygodniu, z jednym zadaniem North Star na tydzień. Po zakupie od razu ląduje w twoim kalendarzu Planline. Każdy kosztuje {zl}, jednorazowo.
          </p>
        </header>
        {CATEGORIES.map((c) => (
          <section key={c} className="shop-cat">
            <h2>{c}</h2>
            <div className="shop-grid">
              {CATALOG.filter((e) => e.category === c).map((e) => (
                <article key={e.id} className="shop-card">
                  <a href={e.path}>
                    <small>
                      {e.weeks} tyg. · {e.tasks} zadań
                    </small>
                    <h3>
                      {e.head} <em>{e.em}</em>
                    </h3>
                    <p>{e.goal}</p>
                    <span>
                      <b>{zl}</b> Zobacz plan
                    </span>
                  </a>
                  {admin && (
                    <a className="shop-card-demo" href={`${e.path}/demo`}>
                      Podgląd zadań
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  )
}
