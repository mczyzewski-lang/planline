import { useEffect, useState } from 'react'
import { addDays, dayMonth, today, weekdayShort, type ISODate } from './dates'
import * as g from './google'
import { plural, t } from './i18n'
import { deleteTasks, getState } from './store'

export interface Cleanup {
  title: string
  time: string
  /** 1 = poniedziałek … 7 = niedziela */
  weekday: number
}

/** Link `/?cleanup=<tytuł>&at=13:00&day=3` otwiera jednorazowe pytanie o usunięcie serii własnych spotkań. */
export function cleanupFromUrl(): Cleanup | null {
  const p = new URLSearchParams(location.search)
  const title = (p.get('cleanup') ?? '').trim()
  const time = p.get('at') ?? ''
  const weekday = Number(p.get('day'))
  if (!title || !/^\d{2}:\d{2}$/.test(time) || !(weekday >= 1 && weekday <= 7)) return null
  for (const k of ['cleanup', 'at', 'day']) p.delete(k)
  history.replaceState(null, '', location.pathname + (p.size ? `?${p}` : ''))
  return { title: title.slice(0, 200), time, weekday }
}

type Found = { id: string; date: ISODate; guests: number }

/** Jednorazowe pytanie: usunąć z Kalendarza Google wszystkie własne spotkania o tym tytule, dniu i godzinie? Nic nie znika bez potwierdzenia. */
export function CleanupDialog({ ask, onClose, toast }: { ask: Cleanup; onClose: () => void; toast: (msg: string) => void }) {
  const [found, setFound] = useState<Found[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<number | null>(null)
  const from = today()
  const to = addDays(from, 550)
  // dowolny dzień o tym numerze - tylko po to, żeby nazwać dzień tygodnia w języku użytkownika
  const dayName = weekdayShort(addDays('2026-12-14', ask.weekday - 1))

  useEffect(() => {
    let gone = false
    g.findOwnEvents(ask.title, ask.time, ask.weekday, from, to)
      .then((list) => !gone && setFound(list))
      .catch((e) => !gone && setError(e instanceof Error ? e.message : t('Nie udało się połączyć z Kalendarzem Google.')))
    return () => {
      gone = true
    }
  }, [])

  const remove = async () => {
    if (!found) return
    let n = 0
    const gone: string[] = []
    setDone(0)
    try {
      for (const e of found) {
        await g.deleteEvent(e.id)
        gone.push(e.id)
        setDone(++n)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Nie udało się połączyć z Kalendarzem Google.'))
    }
    // te same spotkania znikają z planu
    const ids = new Set(gone)
    deleteTasks(getState().tasks.filter((x) => x.gEventId && ids.has(x.gEventId)).map((x) => x.id))
    if (n === found.length) {
      toast(t('Usunięto spotkania z Kalendarza Google: {n}', { n }))
      onClose()
    } else {
      setFound(found.slice(n))
      setDone(null)
    }
  }

  const busy = done !== null
  const guests = found?.some((e) => e.guests > 0)
  const word = (n: number) => plural(n, ['spotkanie', 'spotkania', 'spotkań'], ['meeting', 'meetings'])

  return (
    <div className="sheet-backdrop" onClick={busy ? undefined : onClose}>
      <div className="sheet cleanup" role="alertdialog" aria-modal="true" aria-label={t('Usuwanie spotkań')} onClick={(e) => e.stopPropagation()}>
        <h2>{t('Usunąć spotkania „{title}”?', { title: ask.title })}</h2>
        {error && <p className="note note--warn">{error}</p>}
        {!found && !error && <img src="./logo-loader.gif" alt={t('Wczytuję…')} width={64} height={64} />}
        {found && found.length === 0 && <p>{t('W Twoim Kalendarzu Google nie ma nadchodzących spotkań „{title}” ({day}, {time}), które sam zorganizowałeś.', { title: ask.title, day: dayName, time: ask.time })}</p>}
        {found && found.length > 0 && (
          <>
            <p>
              {t('Spotkania „{title}” ({day}, {time}) w Kalendarzu Google: {n}. Pierwsze {from}, ostatnie {to}.', {
                n: found.length,
                title: ask.title,
                day: dayName,
                time: ask.time,
                from: `${dayMonth(found[0].date)} ${found[0].date.slice(0, 4)}`,
                to: `${dayMonth(found[found.length - 1].date)} ${found[found.length - 1].date.slice(0, 4)}`,
              })}
            </p>
            <p className="cleanup-dates">{found.slice(0, 12).map((e) => dayMonth(e.date)).join(', ')}{found.length > 12 ? '…' : ''}</p>
            <p className="hint">
              {t('Znikną z Kalendarza Google i z planu. Tego nie da się cofnąć w Planline.')} {guests && t('Goście dostaną od Google informację o odwołaniu.')}
            </p>
          </>
        )}
        <div className="btn-row">
          <button className="btn btn--ghost" onClick={onClose} disabled={busy}>
            {found?.length ? t('Zostaw') : t('Zamknij')}
          </button>
          {found && found.length > 0 && (
            <button className="btn btn--danger" onClick={remove} disabled={busy}>
              {busy ? t('Usuwam {done} z {all}…', { done: done!, all: found.length }) : `${t('Usuń')} ${found.length} ${word(found.length)}`}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
