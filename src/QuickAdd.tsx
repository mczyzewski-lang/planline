import { useState, type Ref } from 'react'
import { formatDuration, type ISODate } from './dates'
import { ArrowUp, Clock, Plus, Star } from './icons'
import { parseInput } from './parse'
import { addTask } from './store'

interface Props {
  date: ISODate | null
  variant: 'inline' | 'bar'
  placeholder?: string
  inputRef?: Ref<HTMLInputElement>
}

/** Pole szybkiego dodawania z podglądem tego, jak wpis zostanie zrozumiany. */
export function QuickAdd({ date, variant, placeholder, inputRef }: Props) {
  const [value, setValue] = useState('')
  const parsed = value.trim() ? parseInput(value) : null
  const hasMeta = parsed && (parsed.time || parsed.duration || parsed.northStar)

  const submit = () => {
    if (!value.trim()) return
    addTask(value, date)
    setValue('')
  }

  return (
    <form
      className={`quickadd quickadd--${variant}`}
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      {hasMeta && (
        <div className="quickadd-preview" aria-live="polite">
          {parsed.northStar && (
            <span className="chip chip--star">
              <Star filled width={12} height={12} /> North Star
            </span>
          )}
          {parsed.time && date && (
            <span className="chip chip--accent">
              <Clock width={12} height={12} /> {parsed.time}
            </span>
          )}
          {parsed.duration && <span className="chip chip--accent">{formatDuration(parsed.duration)}</span>}
          <span className="quickadd-title">{parsed.title}</span>
        </div>
      )}
      <div className="quickadd-row">
        {variant === 'inline' && <Plus className="quickadd-plus" width={16} height={16} />}
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder ?? 'Dodaj zadanie'}
          aria-label="Nowe zadanie"
          enterKeyHint="done"
          autoComplete="off"
        />
        {variant === 'bar' && (
          <button type="submit" className="quickadd-send" disabled={!value.trim()} aria-label="Dodaj zadanie">
            <ArrowUp />
          </button>
        )}
      </div>
    </form>
  )
}
