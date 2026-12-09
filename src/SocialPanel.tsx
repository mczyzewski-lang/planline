import { useEffect, useRef, useState } from 'react'
import { Avatar } from './Avatar'
import { signIn } from './auth'
import { addDays, dayMonth, formatDuration, today, weekdayShort, type ISODate } from './dates'
import { GoogleG } from './Login'
import { ArrowUp, Calendar, Chat, Check, ChevLeft, Clock, Close, Copy, Hash, Plus, Reset, Trash } from './icons'
import { parseInput } from './parse'
import {
  CHANNEL,
  actOnSpaceTask,
  addSpaceTask,
  closeSocial,
  inviteTitle,
  closeThread,
  connectSocial,
  inviteUrl,
  messagesOf,
  openThread,
  person,
  proposeTask,
  removeMember,
  renameSpace,
  resetInvite,
  respond,
  sendText,
  useSocial,
  type Message,
  type Person,
  type Space,
  type SpaceTask,
  type ThreadRef,
} from './social'

interface Props {
  toast: (msg: string) => void
}

const first = (name: string) => name.split(' ')[0]
const clock = (iso: string) => new Date(iso).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })
const dayLabel = (iso: string) => {
  const d = new Date(iso)
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return key === today() ? 'Dziś' : key === addDays(today(), -1) ? 'Wczoraj' : `${weekdayShort(key)}, ${dayMonth(key)}`
}
const when = (date: ISODate | null) => (!date ? 'Później' : date === today() ? 'Dziś' : date === addDays(today(), 1) ? 'Jutro' : `${weekdayShort(date)} ${dayMonth(date)}`)

/** Panel przestrzeni: lista rozmów albo otwarta rozmowa. */
export function SocialPanel({ toast }: Props) {
  const s = useSocial()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      if (s.view) closeThread()
      else closeSocial()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [s.view])

  const space = s.view ? s.spaces.find((x) => x.id === s.view!.spaceId) : null
  const peer = s.view && s.view.peer !== CHANNEL ? person(s.view.spaceId, s.view.peer) : null
  const inThread = s.status === 'ready' && s.view && space && (s.view.peer === CHANNEL || peer)

  return (
    <aside className="panel social" role="dialog" aria-label="Przestrzenie">
      <header className="panel-bar">
        {inThread ? (
          <>
            <button className="iconbtn" onClick={closeThread} aria-label="Wróć do listy rozmów">
              <ChevLeft />
            </button>
            {peer ? <Avatar user={peer} size={30} /> : <span className="social-hash"><Hash width={16} height={16} /></span>}
            <div className="social-title">
              <strong>{peer ? peer.name : 'Wspólny kanał'}</strong>
              <small>{space!.name}</small>
            </div>
          </>
        ) : (
          <div className="social-title social-title--home">
            <strong>Przestrzenie</strong>
          </div>
        )}
        <span className="panel-bar-spacer" />
        <button className="iconbtn" onClick={closeSocial} aria-label="Zamknij">
          <Close />
        </button>
      </header>

      {s.status !== 'ready' ? (
        <Gate toast={toast} />
      ) : inThread ? (
        <Thread key={`${s.view!.spaceId}:${s.view!.peer}`} view={s.view!} me={s.me!} peer={peer ?? null} toast={toast} />
      ) : (
        <div className="panel-body social-home">
          {[...s.spaces].sort((a, b) => Number(b.tasks.some((t) => t.status === 'open')) - Number(a.tasks.some((t) => t.status === 'open'))).map((sp) => (
            <SpaceCard key={sp.id} space={sp} me={s.me!} toast={toast} />
          ))}
          <p className="hint">
            Nikt nie widzi Twojego planu. Inni widzą tylko rozmowy z Tobą i status zadań, które wziąłeś z przestrzeni albo dostałeś w propozycji.
          </p>
        </div>
      )}
    </aside>
  )
}

/** Stan przed połączeniem: zaproszenie, logowanie albo brak serwera. */
function Gate({ toast }: Props) {
  const s = useSocial()
  const [busy, setBusy] = useState(false)
  const login = async () => {
    setBusy(true)
    try {
      await signIn()
      await connectSocial().catch((e) => toast((e as Error).message))
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="panel-body social-gate">
      <span className="social-gate-icon">
        <Chat width={28} height={28} />
      </span>
      {s.invite ? (
        <>
          <h3>{inviteTitle(s.invite)}</h3>
          <p>Zaloguj się, żeby dołączyć: weźmiesz zadania do swojego planu jednym kliknięciem i pogadacie o szczegółach. Twojego planu nikt nie zobaczy.</p>
        </>
      ) : (
        <>
          <h3>Oddawaj zadania jednym linkiem</h3>
          <p>Wypisz w przestrzeni zadania do zrobienia i wyślij link. Kto dołączy, bierze zadanie do swojego planu — a Ty widzisz, kto co robi i kiedy skończył. Plan każdego zostaje prywatny.</p>
        </>
      )}
      {s.status === 'unavailable' ? (
        <p className="social-gate-warn">Przestrzenie nie są jeszcze włączone na serwerze (brak połączenia z bazą danych).</p>
      ) : s.status === 'loading' || busy ? (
        <img src="./logo-loader.gif" alt="Łączę…" width={72} height={72} />
      ) : (
        <button className="btn btn--google" onClick={login}>
          <GoogleG /> Zaloguj się przez Google
        </button>
      )}
    </div>
  )
}

function SpaceCard({ space, me, toast }: { space: Space; me: Person; toast: Props['toast'] }) {
  const mine = space.ownerId === me.id
  const others = space.members.filter((m) => m.id !== me.id)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(space.name)
  const [removing, setRemoving] = useState<Person | 'self' | null>(null)
  const run = (p: Promise<unknown>): Promise<unknown> => p.catch((e) => toast((e as Error).message))

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl(space.inviteCode!))
      toast('Link z zaproszeniem skopiowany.')
    } catch {
      toast('Nie udało się skopiować — zaznacz link ręcznie.')
    }
  }

  return (
    <section className="social-space">
      <header>
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim()) run(renameSpace(space.id, name))
              setEditing(false)
            }}
          >
            <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setEditing(false)} maxLength={60} aria-label="Nazwa przestrzeni" />
          </form>
        ) : (
          <h3 onDoubleClick={() => mine && setEditing(true)} title={mine ? 'Kliknij dwukrotnie, aby zmienić nazwę' : undefined}>
            {space.name}
          </h3>
        )}
        {mine ? <span className="chip chip--accent">Twoja</span> : (
          <button className="social-leave" onClick={() => setRemoving('self')}>
            Opuść
          </button>
        )}
      </header>

      <SpaceTasks space={space} me={me} run={run} toast={toast} />

      {mine && space.inviteCode && (
        <p className="social-why">
          <strong>Zaproś do realizacji.</strong> Kto otworzy link i się zaloguje, zobaczy zadania powyżej i weźmie je do swojego planu jednym kliknięciem. Ty widzisz, kto co robi i kiedy skończył — bez
          dopytywania.
        </p>
      )}
      {mine && space.inviteCode && (
        <div className="social-invite">
          <input readOnly value={inviteUrl(space.inviteCode)} onFocus={(e) => e.currentTarget.select()} aria-label="Link z zaproszeniem" />
          <button className="btn" onClick={copy}>
            <Copy width={16} height={16} /> Kopiuj link
          </button>
          <button className="iconbtn" onClick={() => run(resetInvite(space.id).then(() => toast('Stary link przestał działać.')))} aria-label="Wygeneruj nowy link" title="Nowy link — stary przestanie działać">
            <Reset width={18} height={18} />
          </button>
        </div>
      )}

      <ul className="social-list">
        <li>
          <button onClick={() => openThread({ spaceId: space.id, peer: CHANNEL })}>
            <span className="social-hash">
              <Hash width={16} height={16} />
            </span>
            <span className="social-name">Wspólny kanał</span>
            <Badge n={space.unread[CHANNEL]} />
          </button>
        </li>
        {others.map((m) => (
          <li key={m.id}>
            <button onClick={() => openThread({ spaceId: space.id, peer: m.id })}>
              <Avatar user={m} size={30} />
              <span className="social-name">
                {m.name}
                {m.id === space.ownerId && <small> · właściciel</small>}
              </span>
              <Badge n={space.unread[m.id]} />
            </button>
            {mine && (
              <button className="iconbtn iconbtn--sm social-remove" onClick={() => setRemoving(m)} aria-label={`Usuń z przestrzeni: ${m.name}`}>
                <Close width={14} height={14} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {mine && others.length === 0 && <p className="social-empty">Jeszcze nikogo tu nie ma. Dodaj zadania, wyślij link — kto dołączy, pojawi się tutaj.</p>}

      {removing && (
        <div className="sheet-backdrop confirm-backdrop" onClick={() => setRemoving(null)}>
          <div className="confirm" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{removing === 'self' ? 'Opuścić przestrzeń?' : `Usunąć ${first(removing.name)} z przestrzeni?`}</h3>
            <p>{removing === 'self' ? `Stracisz dostęp do rozmów w „${space.name}”. Wrócić można tylko z nowym zaproszeniem.` : 'Ta osoba straci dostęp do rozmów. Przyjęte już zadania zostaną w jej planie.'}</p>
            <div className="btn-row">
              <button className="btn btn--ghost" onClick={() => setRemoving(null)}>
                Anuluj
              </button>
              <button
                className="btn btn--danger"
                onClick={() => {
                  run(removeMember(space.id, removing === 'self' ? me.id : removing.id))
                  setRemoving(null)
                }}
              >
                {removing === 'self' ? 'Opuść' : 'Usuń'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

/** Zadania wystawione w przestrzeni: każdy może dodać i każdy może wziąć. */
function SpaceTasks({ space, me, run, toast }: { space: Space; me: Person; run: (p: Promise<unknown>) => Promise<unknown>; toast: Props['toast'] }) {
  const [text, setText] = useState('')
  const mine = space.ownerId === me.id
  const open = space.tasks.filter((t) => t.status !== 'done')
  const done = space.tasks.filter((t) => t.status === 'done')
  const add = (e: React.FormEvent) => {
    e.preventDefault()
    const p = parseInput(text)
    if (!p.title) return
    setText('')
    run(addSpaceTask(space.id, { title: p.title, time: p.time, duration: p.duration }))
  }
  const row = (t: SpaceTask) => {
    const who = t.assigneeId ? space.members.find((m) => m.id === t.assigneeId) : null
    const own = t.assigneeId === me.id
    return (
      <li key={t.id} className={`stask stask--${t.status}`}>
        <div className="stask-main">
          <span className="stask-title">{t.title}</span>
          <span className="stask-meta">
            {t.time && (
              <span className="chip chip--accent">
                <Clock width={12} height={12} /> {t.time}
              </span>
            )}
            {t.duration && <span className="chip chip--accent">{formatDuration(t.duration)}</span>}
            {t.status === 'open' ? (
              <small>czeka na chętnego</small>
            ) : (
              <small className="stask-who">
                {who && <Avatar user={who} size={16} />}
                {own ? (t.status === 'done' ? 'Zrobione przez Ciebie' : 'W Twoim planie') : `${who ? first(who.name) : 'Ktoś'} · ${t.status === 'done' ? 'zrobione' : 'w trakcie'}`}
              </small>
            )}
          </span>
        </div>
        {t.status === 'open' && (
          <button className="btn stask-take" onClick={() => run(actOnSpaceTask(t, 'take', today()).then(() => toast('Dodano do planu: dziś.')))}>
            Biorę
          </button>
        )}
        {t.status === 'taken' && own && (
          <button className="proposal-link" onClick={() => run(actOnSpaceTask(t, 'release').then(() => toast('Zadanie wróciło do puli. Usuń je ze swojego planu, jeśli chcesz.')))}>
            Oddaj
          </button>
        )}
        {t.status === 'done' && <Check width={18} height={18} className="stask-check" />}
        {(t.authorId === me.id || mine) && (
          <button className="iconbtn iconbtn--sm social-remove" onClick={() => run(actOnSpaceTask(t, 'delete'))} aria-label={`Usuń zadanie: ${t.title}`}>
            <Close width={14} height={14} />
          </button>
        )}
      </li>
    )
  }
  return (
    <div className="stasks">
      <h4>
        Zadania do wzięcia {space.tasks.length > 0 && <small>{done.length}/{space.tasks.length} zrobione</small>}
      </h4>
      {space.tasks.length > 0 && <ul>{[...open, ...done].map(row)}</ul>}
      <form className="stasks-add" onSubmit={add}>
        <Plus width={16} height={16} />
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={space.tasks.length ? 'Dodaj zadanie' : 'Dodaj pierwsze zadanie'} maxLength={300} enterKeyHint="done" aria-label="Nowe zadanie w przestrzeni" />
        {text.trim() && (
          <button className="iconbtn iconbtn--sm" aria-label="Dodaj">
            <ArrowUp width={16} height={16} />
          </button>
        )}
      </form>
    </div>
  )
}

const Badge = ({ n }: { n?: number }) => (n ? <span className="social-badge">{n > 99 ? '99+' : n}</span> : null)

function Thread({ view, me, peer, toast }: { view: ThreadRef; me: Person; peer: Person | null; toast: Props['toast'] }) {
  const s = useSocial()
  const list = messagesOf(s, view)
  const [text, setText] = useState('')
  const [proposing, setProposing] = useState(false)
  const [date, setDate] = useState<ISODate | ''>(today())
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [list?.length])
  useEffect(() => input.current?.focus(), [proposing])

  const parsed = proposing && text.trim() ? parseInput(text) : null

  const submit = async () => {
    const value = text.trim()
    if (!value) return
    setText('')
    try {
      if (proposing) {
        const p = parseInput(value)
        await proposeTask(view, { title: p.title, date: date || null, time: date ? p.time : null, duration: p.duration })
        setProposing(false)
      } else await sendText(view, value)
    } catch (e) {
      setText(value)
      toast((e as Error).message)
    }
  }

  let lastDay = ''
  return (
    <>
      <div className="panel-body social-thread">
        {!list ? (
          <img className="social-loading" src="./logo-loader.gif" alt="Wczytuję…" width={64} height={64} />
        ) : list.length === 0 ? (
          <p className="social-empty">
            {peer ? `To początek rozmowy z ${first(peer.name)}. Napisz coś albo zaproponuj zadanie.` : 'Wspólny kanał widzą wszyscy w tej przestrzeni. Zadania proponuje się w rozmowie z konkretną osobą.'}
          </p>
        ) : (
          list.map((m, i) => {
            const day = dayLabel(m.createdAt)
            const showDay = day !== lastDay
            lastDay = day
            const own = m.senderId === me.id
            const sender = person(view.spaceId, m.senderId)
            const grouped = !showDay && i > 0 && list[i - 1].senderId === m.senderId && list[i - 1].kind === 'text' && m.kind === 'text'
            return (
              <div key={m.id}>
                {showDay && <div className="social-day">{day}</div>}
                <div className={`msg ${own ? 'msg--own' : ''} ${grouped ? 'msg--grouped' : ''}`}>
                  {!own && !grouped && view.peer === CHANNEL && <small className="msg-from">{sender?.name ?? 'Były członek'}</small>}
                  {m.kind === 'task' && m.task ? (
                    <Proposal m={m} own={own} who={own ? (peer ? first(peer.name) : '') : first(sender?.name ?? '')} toast={toast} />
                  ) : (
                    <p className="msg-bubble" title={clock(m.createdAt)}>
                      {m.body}
                    </p>
                  )}
                </div>
              </div>
            )
          })
        )}
        <div ref={end} />
      </div>

      <form
        className={`social-composer ${proposing ? 'is-proposing' : ''}`}
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {proposing && (
          <div className="social-propose">
            <strong>
              <Plus width={14} height={14} /> Propozycja zadania · {peer ? first(peer.name) : ''}
            </strong>
            <div className="pills">
              {(
                [
                  ['Dziś', today()],
                  ['Jutro', addDays(today(), 1)],
                  ['Bez daty', ''],
                ] as const
              ).map(([label, d]) => (
                <button type="button" key={label} className="pill" aria-pressed={date === d} onClick={() => setDate(d)}>
                  {label}
                </button>
              ))}
              <label className="pill" aria-pressed={!!date && date !== today() && date !== addDays(today(), 1)}>
                <Calendar width={14} height={14} />
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Inny dzień" />
              </label>
            </div>
            {parsed && (parsed.time || parsed.duration) && (
              <div className="social-propose-meta">
                {parsed.time && date && (
                  <span className="chip chip--accent">
                    <Clock width={12} height={12} /> {parsed.time}
                  </span>
                )}
                {parsed.duration && <span className="chip chip--accent">{formatDuration(parsed.duration)}</span>}
                <span>{parsed.title}</span>
              </div>
            )}
          </div>
        )}
        <div className="social-composer-row">
          {peer && (
            <button
              type="button"
              className={`iconbtn social-propose-toggle ${proposing ? 'is-on' : ''}`}
              onClick={() => setProposing(!proposing)}
              aria-pressed={proposing}
              aria-label="Zaproponuj zadanie"
              title="Zaproponuj zadanie"
            >
              {proposing ? <Close /> : <Check />}
            </button>
          )}
          <input
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={proposing ? 'np. 13:00 60m Przygotuj ofertę' : 'Napisz wiadomość'}
            aria-label={proposing ? 'Nazwa proponowanego zadania' : 'Wiadomość'}
            maxLength={proposing ? 300 : 4000}
            enterKeyHint="send"
            autoComplete="off"
          />
          <button type="submit" className="quickadd-send" disabled={!text.trim()} aria-label={proposing ? 'Wyślij propozycję' : 'Wyślij'}>
            <ArrowUp />
          </button>
        </div>
      </form>
    </>
  )
}

const STATUS: Record<string, string> = {
  accepted: 'Przyjęte',
  declined: 'Odrzucone',
  done: 'Ukończone',
  withdrawn: 'Wycofane',
}

/** Karta propozycji zadania w rozmowie. */
function Proposal({ m, own, who, toast }: { m: Message; own: boolean; who: string; toast: Props['toast'] }) {
  const task = m.task!
  const [picking, setPicking] = useState(false)
  const [busy, setBusy] = useState(false)
  const act = async (action: 'accept' | 'decline' | 'withdraw', date?: ISODate) => {
    setBusy(true)
    try {
      await respond(m, action, date)
      if (action === 'accept') toast(`Dodano do planu: ${when(date ?? task.date).toLowerCase()}.`)
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy(false)
      setPicking(false)
    }
  }
  return (
    <article className={`proposal proposal--${m.status}`}>
      <small className="proposal-label">{own ? `Twoja propozycja · ${who}` : `${who} proponuje Ci zadanie`}</small>
      <strong className="proposal-title">{task.title}</strong>
      <div className="proposal-meta">
        <span className="chip">
          <Calendar width={12} height={12} /> {when(task.date)}
        </span>
        {task.time && task.date && (
          <span className="chip chip--accent">
            <Clock width={12} height={12} /> {task.time}
          </span>
        )}
        {task.duration && <span className="chip chip--accent">{formatDuration(task.duration)}</span>}
      </div>
      {m.status === 'pending' ? (
        own ? (
          <div className="proposal-actions">
            <span className="proposal-status">Czeka na odpowiedź</span>
            <button className="proposal-link" disabled={busy} onClick={() => act('withdraw')}>
              Wycofaj
            </button>
          </div>
        ) : picking ? (
          <div className="proposal-actions">
            <input className="input" type="date" autoFocus min={today()} onChange={(e) => e.target.value && act('accept', e.target.value)} aria-label="Dzień, na który przyjmujesz zadanie" />
            <button className="proposal-link" onClick={() => setPicking(false)}>
              Anuluj
            </button>
          </div>
        ) : (
          <div className="proposal-actions">
            <button className="btn" disabled={busy} onClick={() => act('accept')}>
              <Check width={16} height={16} /> Przyjmij
            </button>
            <button className="btn btn--ghost" disabled={busy} onClick={() => setPicking(true)}>
              Inny dzień
            </button>
            <button className="iconbtn iconbtn--danger" disabled={busy} onClick={() => act('decline')} aria-label="Odrzuć" title="Odrzuć">
              <Trash width={18} height={18} />
            </button>
          </div>
        )
      ) : (
        <div className="proposal-actions">
          <span className="proposal-status">
            {m.status === 'done' && <Check width={14} height={14} />} {STATUS[m.status ?? ''] ?? ''}
          </span>
        </div>
      )}
    </article>
  )
}
