import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './arrows'
import './styles.css'
import { startGoogleWriteback } from './gsync'
import { planAt } from './shop/plan'

// /vsl to osobna strona (film o metodzie North Star) - ładuje się tylko tam
const Vsl = lazy(() => import('./vsl/Vsl'))
const isVsl = /^\/vsl\/?$/i.test(location.pathname)
// /metoda: ten sam film z ofertą na końcu (prototyp - płatność niepodłączona)
const isOffer = /^\/metoda\/?$/i.test(location.pathname)
// /doers: landing wyzwania 7 Days of Doing
const Doers = lazy(() => import('./doers/Doers'))
const isDoers = /^\/doers\/?$/i.test(location.pathname)
// strony gotowych planów (adresy z katalogu): sprzedaż, płatność, wczytanie planu; /<plan>/demo to podgląd zadań
const PlanPage = lazy(() => import('./shop/PlanPage'))
const isPlan = !!planAt(location.pathname)
// /plany: lista wszystkich gotowych planów
const PlansIndex = lazy(() => import('./shop/PlansIndex'))
const isPlans = /^\/plany\/?$/i.test(location.pathname)
// /privacy i /terms: publiczne dokumenty, dostępne bez logowania
const Legal = lazy(() => import('./legal/Legal'))
const legal = location.pathname.match(/^\/(privacy|terms)\/?$/i)?.[1].toLowerCase() as 'privacy' | 'terms' | undefined

// /admin: panel administratora (lista kont, klucze API)
const Admin = lazy(() => import('./admin/Admin'))
const isAdmin = /^\/admin\/?$/i.test(location.pathname)

startGoogleWriteback()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={null}>
        <Admin />
      </Suspense>
    ) : legal ? (
      <Suspense fallback={null}>
        <Legal doc={legal} />
      </Suspense>
    ) : isPlans ? (
      <Suspense fallback={null}>
        <PlansIndex />
      </Suspense>
    ) : isPlan ? (
      <Suspense fallback={null}>
        <PlanPage />
      </Suspense>
    ) : isDoers ? (
      <Suspense fallback={null}>
        <Doers />
      </Suspense>
    ) : isVsl || isOffer ? (
      <Suspense fallback={null}>
        <Vsl offer={isOffer} />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)

// telefon: klawiatura nie zmienia wysokości strony, więc pełnoekranowe panele dopasowujemy do widocznego obszaru
const vv = window.visualViewport
if (vv) {
  // Część przeglądarek (iOS w trybie aplikacji) zmniejsza przy klawiaturze także innerHeight,
  // więc porównujemy z największą wysokością widzianą przy tej szerokości ekranu.
  let full = 0
  let width = 0
  const fit = () => {
    const root = document.documentElement
    if (window.innerWidth !== width) {
      width = window.innerWidth
      full = 0
    }
    full = Math.max(full, vv.height, window.innerHeight)
    const open = full - vv.height > 120
    root.style.setProperty('--vv-h', `${vv.height}px`)
    root.style.setProperty('--vv-top', `${vv.offsetTop}px`)
    // ile dołu strony zasłania klawiatura - o tyle podnosimy pasek dodawania zadania
    const covered = Math.max(0, root.clientHeight - vv.height - vv.offsetTop)
    root.style.setProperty('--kb-inset', `${open ? covered : 0}px`)
    root.classList.toggle('kb-open', open)
    // iOS przewija stronę pod klawiaturą i chowa górę panelu rozmów - wracamy na początek.
    // Tylko przy otwartym panelu: na liście zadań przewijanie musi działać, żeby pokazać dodane zadanie.
    if (open && document.querySelector('.social, .panel') && (window.scrollY || document.documentElement.scrollTop)) window.scrollTo(0, 0)
    // panel zadania: pole, w którym się pisze, ma zostać widoczne nad klawiaturą (notatki pilnują kursora same)
    const field = document.activeElement
    const scroller = field instanceof HTMLElement && !field.isContentEditable ? field.closest<HTMLElement>('.panel-body') : null
    if (open && field && scroller) {
      const r = field.getBoundingClientRect()
      const view = scroller.getBoundingClientRect()
      const limit = Math.min(view.bottom, vv.offsetTop + vv.height) - 20
      if (r.bottom > limit) scroller.scrollTop += r.bottom - limit
      else if (r.top < view.top + 8) scroller.scrollTop -= view.top + 8 - r.top
    }
  }
  vv.addEventListener('resize', fit)
  vv.addEventListener('scroll', fit)
  fit()
}

// aplikacja instalowalna (PWA); w trybie deweloperskim service worker tylko by przeszkadzał
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((reg) =>
        reg.active?.postMessage({
          cache: performance
            .getEntriesByType('resource')
            .map((r) => r.name)
            .filter((u) => u.startsWith(location.origin)),
        }),
      )
      .catch(() => {}),
  )
}
