import { useEffect, useState, type Ref } from 'react'
import { formatDuration, type ISODate } from './dates'
import { ArrowUp, Clock, Mic, Plus, Star } from './icons'
import { parseInput } from './parse'
import { notify } from './notify'
import { useSocial } from './social'
import { addTask, getState } from './store'
import { maybeAskIcons } from './taskIcons'
import { checkVoice, useVoiceEnabled } from './voice'
import { VoiceSheet } from './VoiceSheet'
import { t } from './i18n'

interface Props {
  date: ISODate | null
  variant: 'inline' | 'bar'
  placeholder?: string
  inputRef?: Ref<HTMLInputElement>
}

const TIME = /^(\d{1,2})[:.](\d{2})\s+/
const DUR = /^(\S+)\s+/

interface Meta {
  northStar: boolean
  time: string | null
  duration: number | null
}
const EMPTY: Meta = { northStar: false, time: null, duration: null }

/** Zamienia wpisane na początku „*”, „hh:mm ” i „XXm ” na znaczniki; zwraca resztę tekstu. */
function absorb(text: string, meta: Meta, withTime: boolean): [string, Meta] {
  let rest = text
  let m = meta
  for (;;) {
    // spacja zaraz po znaczniku nie jest częścią nazwy
    if (m.northStar || m.time || m.duration) rest = rest.trimStart()
    if (!m.northStar && !m.time && !m.duration && rest.startsWith('*')) {
      m = { ...m, northStar: true }
      rest = rest.slice(1).trimStart()
      continue
    }
    const tm = withTime && !m.time && !m.duration ? TIME.exec(rest) : null
    if (tm && Number(tm[1]) <= 23 && Number(tm[2]) <= 59) {
      m = { ...m, time: `${tm[1].padStart(2, '0')}:${tm[2]}` }
      rest = rest.slice(tm[0].length)
      continue
    }
    const d = !m.duration ? DUR.exec(rest) : null
    const parsed = d ? parseInput(`${d[1]} x`) : null
    if (d && parsed?.duration && parsed.title === 'x') {
      m = { ...m, duration: parsed.duration }
      rest = rest.slice(d[0].length)
      continue
    }
    return [rest, m]
  }
}

/** Pole szybkiego dodawania: godzina, czas trwania i North Star zamieniają się w znaczniki już podczas pisania. */
export function QuickAdd({ date, variant, placeholder, inputRef }: Props) {
  const [value, setValue] = useState('')
  const [meta, setMeta] = useState<Meta>(EMPTY)
  const hasMeta = meta.northStar || meta.time || meta.duration
  const voice = useVoiceEnabled() && variant === 'bar'
  const [recording, setRecording] = useState(false)
  // konto może się zalogować już po otwarciu aplikacji - wtedy pytamy serwer jeszcze raz
  const signedIn = Boolean(useSocial().me)
  useEffect(() => {
    if (variant === 'bar') checkVoice()
  }, [variant, signedIn])

  const change = (text: string) => {
    const [rest, next] = absorb(text, meta, !!date)
    setValue(rest)
    setMeta(next)
  }

  /** Backspace na początku pola zdejmuje ostatni znacznik. */
  const popMeta = () => {
    if (meta.duration) setMeta({ ...meta, duration: null })
    else if (meta.time) setMeta({ ...meta, time: null })
    else if (meta.northStar) setMeta({ ...meta, northStar: false })
  }

  const submit = () => {
    if (!value.trim()) return
    const added = addTask(`${meta.northStar ? '* ' : ''}${meta.time ? `${meta.time} ` : ''}${meta.duration ? `${meta.duration}m ` : ''}${value}`, date)
    // nowe zadanie może wylądować poza ekranem (zwłaszcza na telefonie) - pokazujemy, gdzie jest
    if (added) maybeAskIcons(added, getState().settings)
    if (added)
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(`[data-task-id="${added.id}"]`)
        if (!el) return
        // widoczny kawałek listy: od paska dni do paska dodawania (który przy klawiaturze stoi nad nią)
        const r = el.getBoundingClientRect()
        const view = window.visualViewport?.height ?? window.innerHeight
        const bar = document.querySelector('.composer')?.getBoundingClientRect()
        const bottom = Math.min(view, bar && bar.height ? bar.top : view) - 12
        const top = Math.max(70, document.querySelector('.strip')?.getBoundingClientRect().bottom ?? 0) + 8
        if (r.bottom > bottom) window.scrollBy({ top: r.bottom - bottom, behavior: 'smooth' })
        else if (r.top < top) window.scrollBy({ top: r.top - top, behavior: 'smooth' })
        el.classList.add('task--landed')
        setTimeout(() => el.classList.remove('task--landed'), 1800)
      })
    setValue('')
    setMeta(EMPTY)
  }

  return (
    <form
      className={`quickadd quickadd--${variant}`}
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="quickadd-row">
        {variant === 'inline' && <Plus className="quickadd-plus" width={16} height={16} />}
        {meta.northStar && (
          <button type="button" className="chip chip--star" onClick={() => setMeta({ ...meta, northStar: false })} title={t('Usuń North Star')}>
            <Star filled width={12} height={12} />
          </button>
        )}
        {meta.time && (
          <button type="button" className="chip chip--accent" onClick={() => setMeta({ ...meta, time: null })} title={t('Usuń godzinę')}>
            <Clock width={12} height={12} /> {meta.time}
          </button>
        )}
        {meta.duration && (
          <button type="button" className="chip chip--accent" onClick={() => setMeta({ ...meta, duration: null })} title={t('Usuń czas trwania')}>
            {formatDuration(meta.duration)}
          </button>
        )}
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && hasMeta && e.currentTarget.selectionStart === 0 && e.currentTarget.selectionEnd === 0) {
              e.preventDefault()
              popMeta()
            }
          }}
          placeholder={hasMeta ? t('Nazwa zadania') : (placeholder ?? t('Dodaj zadanie'))}
          aria-label={t('Nowe zadanie')}
          enterKeyHint="done"
          autoComplete="off"
        />
        {voice && !value.trim() && !hasMeta && (
          <button type="button" className="quickadd-send quickadd-mic" onClick={() => setRecording(true)} aria-label={t('Dodaj zadania notatką głosową')}>
            <Mic />
          </button>
        )}
        {variant === 'bar' && !(voice && !value.trim() && !hasMeta) && (
          <button type="submit" className="quickadd-send" disabled={!value.trim()} aria-label={t('Dodaj zadanie')}>
            <ArrowUp />
          </button>
        )}
      </div>
      {recording && (
        <VoiceSheet day={date} onClose={() => setRecording(false)} onAdded={(n) => notify(n === 1 ? t('Dodano zadanie z notatki głosowej.') : t('Dodano zadania z notatki głosowej: {n}.', { n }))} />
      )}
    </form>
  )
}
