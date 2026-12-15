import { getState } from './store'
import { useEffect, useRef, useState } from 'react'
import { locale, t as tr } from './i18n'
import { createPortal } from 'react-dom'
import { Avatar } from './Avatar'
import { signIn } from './auth'
import { addDays, dayMonth, formatDuration, today, weekdayShort, type ISODate } from './dates'
import { GoogleG } from './Login'
import { HowVideo } from './HowVideo'
import { ArrowUp, Calendar, Chat, Check, ChevLeft, ChevRight, Clock, Close, Copy, Hash, ListCheck, More, Spaces, Pencil, Play, Plus, Share, Reset, Trash, Users } from './icons'
import { richText, toggleList, toggleMark } from './chatFormat'
import { parseInput } from './parse'
import {
  CHANNEL,
  commentOnTask,
  loadChannel,
  taskComments,
  actOnSpaceTask,
  assignSpaceTask,
  offeredToMe,
  addSpaceTask,
  closeSocial,
  inviteTitle,
  closeThread,
  createSpace,
  deleteSpace,
  editSpaceTask,
  setSpaceTab,
  setChannelVisible,
  connectSocial,
  inviteUrl,
  messagesOf,
  openThread,
  person,
  proposeTask,
  removeMember,
  renameSpace,
  setSpaceIcon,
  resetInvite,
  respond,
  sendText,
  useSocial,
  spaceTaskOf,
  openSpace,
  type Mention,
  type Message,
  type Person,
  type Space,
  type SpaceTask,
  type ThreadRef,
} from './social'

interface Props {
  toast: (msg: string) => void
  /** otwiera zadanie z własnego planu w panelu bocznym */
  onOpenTask?: (id: string) => void
}

const first = (name: string) => name.split(' ')[0]
const clock = (iso: string) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
const dayLabel = (iso: string) => {
  const d = new Date(iso)
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return key === today() ? tr('Dziś') : key === addDays(today(), -1) ? tr('Wczoraj') : `${weekdayShort(key)}, ${dayMonth(key)}`
}
const when = (date: ISODate | null) => (!date ? tr('Później') : date === today() ? tr('Dziś') : date === addDays(today(), 1) ? tr('Jutro') : `${weekdayShort(date)} ${dayMonth(date)}`)

/** Panel przestrzeni: lista przestrzeni, jedna przestrzeń (zadania · czat · ludzie) albo rozmowa 1:1. */
export function SocialPanel({ toast, onOpenTask }: Props) {
  const s = useSocial()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.stopPropagation()
      if (s.view && s.view.peer !== CHANNEL) openThread({ spaceId: s.view.spaceId, peer: CHANNEL })
      else if (s.view) closeThread()
      else closeSocial()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [s.view])

  const space = s.view ? s.spaces.find((x) => x.id === s.view!.spaceId) : null
  const peer = s.view && s.view.peer !== CHANNEL ? person(s.view.spaceId, s.view.peer) : null
  const ready = s.status === 'ready'
  const inSpace = ready && s.view && space && s.view.peer === CHANNEL
  const inDm = ready && s.view && space && peer

  // telefon: „wróć” chowa warstwę (przestrzeń zjeżdża w dół, panel wysuwa się w prawo) i odsłania to, co pod nią
  const [leaving, setLeaving] = useState<'panel' | 'layer' | null>(null)
  const slides = () => matchMedia('(max-width: 959px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const leavePanel = () => (slides() ? setLeaving('panel') : closeSocial())
  const leaveLayer = () => (slides() ? setLeaving('layer') : closeThread())
  const layer = inSpace || inDm
  // przycisk przestrzeni pod oknem zamyka je tą samą animacją co strzałka wstecz
  useEffect(() => {
    const leave = () => (slides() ? setLeaving('panel') : closeSocial())
    window.addEventListener('planline:social-leave', leave)
    return () => window.removeEventListener('planline:social-leave', leave)
  }, [])

  return (
    <aside
      className={`panel social ${leaving === 'panel' ? 'panel--leaving' : ''}`}
      role="dialog"
      aria-label={tr('Przestrzenie')}
      onAnimationEnd={(e) => {
        if (leaving !== 'panel' || e.target !== e.currentTarget) return
        setLeaving(null)
        closeSocial()
      }}
    >
      <header className="panel-bar">
        <span className="panel-mark" aria-hidden="true">
          <Spaces />
        </span>
        <div className="social-title social-title--home">
          <strong>{tr('Przestrzenie')}</strong>
        </div>
        <span className="panel-bar-spacer" />
        <HomeMenu />
        <button className="iconbtn panel-close" onClick={leavePanel} aria-label={tr('Zamknij')}>
          <Close />
        </button>
      </header>
      {ready ? <Home spaces={s.spaces} toast={toast} /> : <Gate toast={toast} />}

      {layer && (
        <>
          {/* telefon: pasek listy przestrzeni nad arkuszem - dotknięcie wraca do niej */}
          <button className={`social-scrim ${leaving === 'layer' ? 'social-scrim--leaving' : ''}`} onClick={leaveLayer} aria-label={tr('Wróć do listy przestrzeni')} />
          <div
            className={`social-layer ${leaving === 'layer' ? 'social-layer--leaving' : ''}`}
            onAnimationEnd={(e) => {
              if (leaving !== 'layer' || e.target !== e.currentTarget) return
              setLeaving(null)
              closeThread()
            }}
          >
            <header className="panel-bar">
              <button
                className={`iconbtn social-back ${inDm ? '' : 'social-back--space'}`}
                onClick={() => (inDm ? openThread({ spaceId: space!.id, peer: CHANNEL }) : leaveLayer())}
                aria-label={inDm ? tr('Wróć do przestrzeni') : tr('Wróć do listy przestrzeni')}
              >
                <ChevLeft />
              </button>
              {peer ? <Avatar user={peer} size={30} /> : <SpaceIcon space={space!} />}
              <div className="social-title">
                <strong>{peer ? peer.name : space!.name}</strong>
                <small>
                  {peer ? space!.name : people(space!.members.length)}
                  {inSpace && space!.inviteCode && (
                    <>
                      {' · '}
                      <button className="social-invite-link" onClick={() => shareInvite(space!, toast)}>
                        {tr('Dodaj osoby')}
                      </button>
                    </>
                  )}
                </small>
              </div>
              <span className="panel-bar-spacer" />
              {inSpace && (
                <span className="social-faces" title={space!.members.map((m) => m.name).join(', ')}>
                  {space!.members.slice(0, 3).map((m) => (
                    <Avatar key={m.id} user={m} size={24} />
                  ))}
                  {space!.members.length > 3 && <small>+{space!.members.length - 3}</small>}
                  {space!.inviteCode && (
                    <button className="social-face-add" onClick={() => shareInvite(space!, toast)} aria-label={tr('Dodaj osoby')} title={tr('Dodaj osoby')}>
                      <Plus width={13} height={13} />
                    </button>
                  )}
                </span>
              )}
              {inSpace && <SpaceMenu key={space!.id} space={space!} me={s.me!} toast={toast} />}
              {/* telefon: przestrzeń zamyka się krzyżykiem po prawej (zwija się w dół), bez strzałki po lewej */}
              {!inDm && (
                <button className="iconbtn layer-close" onClick={leaveLayer} aria-label={tr('Wróć do listy przestrzeni')}>
                  <Close />
                </button>
              )}
              <button className="iconbtn panel-close" onClick={leavePanel} aria-label={tr('Zamknij')}>
                <Close />
              </button>
            </header>
            {inDm ? (
              <Thread key={`${s.view!.spaceId}:${s.view!.peer}`} view={s.view!} me={s.me!} peer={peer!} space={space!} toast={toast} />
            ) : (
              <SpaceView key={space!.id} space={space!} me={s.me!} toast={toast} onOpenTask={onOpenTask} />
            )}
          </div>
        </>
      )}
    </aside>
  )
}

const people = (n: number) => (n === 1 ? tr('tylko Ty') : n < 5 ? tr('{n} osoby', { n }) : tr('{n} osób', { n }))
const sumUnread = (sp: Space, meId?: number) => Object.values(sp.unread).reduce((a, b) => a + b, 0) + offeredToMe(sp, meId)

/** Lista przestrzeni i tworzenie nowej. */
function Home({ spaces, toast }: { spaces: Space[]; toast: Props['toast'] }) {
  const meId = useSocial().me?.id
  const [how, setHow] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || busy) return
    setBusy(true)
    try {
      await createSpace(name)
      setName('')
      setAdding(false)
    } catch (err) {
      toast((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const form = (
    <form className="social-create" onSubmit={create}>
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('Nazwa, np. Remont biura')} maxLength={60} aria-label={tr('Nazwa nowej przestrzeni')} />
      <button className="btn" disabled={!name.trim() || busy}>
        {tr('Utwórz')}
      </button>
    </form>
  )
  if (!spaces.length)
    return (
      <div className="panel-body social-home social-first">
        <span className="social-gate-icon">
          <Chat width={28} height={28} />
        </span>
        <h3>{tr('Utwórz pierwszą przestrzeń')}</h3>
        <p>{tr('Przestrzeń to wspólna lista zadań i czat dla ludzi, z którymi coś robisz. Twój własny plan zostaje prywatny.')}</p>
        <ol className="social-steps">
          <li>
            <strong>{tr('Nazwij przestrzeń')}</strong> {tr('- projekt, zespół albo dom.')}
          </li>
          <li>
            <strong>{tr('Dodaj zadania')}</strong>{tr(', które są do zrobienia.')}
          </li>
          <li>
            <strong>{tr('Wyślij link')}</strong> {tr('- kto dołączy, bierze zadanie do swojego planu, a wszyscy widzą, kto co robi.')}
          </li>
        </ol>
        <button className="how-link" onClick={() => setHow(true)}>
          {tr('▶ Zobacz film: jak to działa (45 s)')}
        </button>
        {how && <HowItWorks onClose={() => setHow(false)} />}
        {form}
      </div>
    )
  return (
    <div className="panel-body social-home">
      <ul className="social-list social-spaces space-cards">
        {spaces.map((sp) => {
          const free = sp.tasks.filter((t) => t.status === 'open').length
          const solo = sp.members.length <= 1
          return (
            <li key={sp.id}>
              <button onClick={() => openThread({ spaceId: sp.id, peer: CHANNEL })}>
                <SpaceIcon space={sp} size={48} />
                <span className="social-name">
                  {sp.name}
                  <small>
                    {solo ? (
                      <>
                        {tr('tylko Ty')} · <em>{tr('zaproś kogoś')}</em>
                      </>
                    ) : (
                      people(sp.members.length)
                    )}
                    {sp.tasks.length > 0 && (free ? <span className="space-pill">{tr('{n} do wzięcia', { n: free })}</span> : ` · ${tr('wszystko rozdane')}`)}
                  </small>
                </span>
                {!solo && (
                  <span className="space-faces" aria-hidden="true">
                    {sp.members.slice(0, 3).map((m) => (
                      <Avatar key={m.id} user={m} size={26} />
                    ))}
                    {sp.members.length > 3 && <span className="space-more">+{sp.members.length - 3}</span>}
                  </span>
                )}
                <Badge n={sumUnread(sp, meId)} />
                <ChevRight className="space-go" width={18} height={18} />
              </button>
            </li>
          )
        })}
      </ul>
      <div className="social-bottom">
        {how && <HowItWorks onClose={() => setHow(false)} />}
        <ul className="social-list social-spaces">
          <li className="social-add">
            {adding ? (
              <form
                className="social-create"
                onSubmit={create}
                onKeyDown={(e) => {
                  if (e.key !== 'Escape') return
                  e.preventDefault()
                  setAdding(false)
                }}
              >
                <input
                  className="input"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => !name.trim() && setAdding(false)}
                  placeholder={tr('Nazwa, np. Remont biura')}
                  maxLength={60}
                  aria-label={tr('Nazwa nowej przestrzeni')}
                />
                <button className="btn" disabled={!name.trim() || busy}>
                  {tr('Utwórz')}
                </button>
              </form>
            ) : (
              <button onClick={() => setAdding(true)}>
                <span className="social-hash social-hash--add" style={{ width: 32, height: 32 }}>
                  <Plus width={18} height={18} />
                </span>
                <span className="social-name">{tr('Nowa przestrzeń')}</span>
              </button>
            )}
          </li>
        </ul>
        <p className="hint hint--below">
          {tr('Nikt nie widzi Twojego planu. Inni widzą tylko to, co dzieje się w przestrzeni: zadania, kto je wziął i rozmowy.')}{' '}
          <button className="how-link" onClick={() => setHow(true)}>
            {tr('Zobacz, jak to działa')}
          </button>
        </p>
      </div>
    </div>
  )
}

/** Znak przestrzeni: wybrane emoji, własna grafika albo domyślny „#”. */
function SpaceIcon({ space, size = 30 }: { space: Space; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.55 }
  if (space.icon?.startsWith('data:image/')) return <img className="social-hash social-hash--img" src={space.icon} alt="" style={style} />
  return (
    <span className="social-hash" style={style}>
      {space.icon || <Hash width={size * 0.53} height={size * 0.53} />}
    </span>
  )
}

const EMOJI = ['🚀', '🎯', '💼', '🏠', '🛠️', '📣', '🎨', '📚', '💡', '🌱', '🏋️', '✈️', '🎉', '❤️']

const CROP = 240

/** Kadrowanie wgranej grafiki: przesuwanie palcem lub myszą, powiększanie suwakiem, kółkiem albo szczypnięciem. */
function Cropper({ file, onDone, onCancel, onError }: { file: File; onDone: (icon: string) => void; onCancel: () => void; onError: () => void }) {
  const [bmp, setBmp] = useState<ImageBitmap | null>(null)
  const [url, setUrl] = useState('')
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const fail = useRef(onError)
  fail.current = onError

  useEffect(() => {
    let alive = true
    const u = URL.createObjectURL(file)
    setUrl(u)
    createImageBitmap(file).then(
      (b) => alive && setBmp(b),
      () => alive && fail.current(),
    )
    return () => {
      alive = false
      URL.revokeObjectURL(u)
    }
  }, [file])

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onCancel])

  const scale = bmp ? (CROP / Math.min(bmp.width, bmp.height)) * zoom : 1
  const clamp = (p: { x: number; y: number }, sc = scale) => {
    if (!bmp) return p
    const mx = Math.max(0, (bmp.width * sc - CROP) / 2)
    const my = Math.max(0, (bmp.height * sc - CROP) / 2)
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) }
  }
  const zoomTo = (z: number) => {
    if (!bmp) return
    const nz = Math.min(4, Math.max(1, z))
    const k = nz / zoom
    setZoom(nz)
    setPos((p) => clamp({ x: p.x * k, y: p.y * k }, (CROP / Math.min(bmp.width, bmp.height)) * nz))
  }

  const save = () => {
    if (!bmp) return
    const c = document.createElement('canvas')
    c.width = c.height = 96
    const side = CROP / scale
    const sx = bmp.width / 2 - pos.x / scale - side / 2
    const sy = bmp.height / 2 - pos.y / scale - side / 2
    const ctx = c.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bmp, sx, sy, side, side, 0, 0, 96, 96)
    const webp = c.toDataURL('image/webp', 0.85)
    onDone(webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.85))
  }

  return (
    <div className="sheet-backdrop confirm-backdrop" onClick={onCancel}>
      <div className="confirm cropper" role="dialog" aria-modal="true" aria-label={tr('Kadrowanie grafiki')} onClick={(e) => e.stopPropagation()}>
        <h3>{tr('Wykadruj grafikę')}</h3>
        <div
          className="cropper-stage"
          style={{ width: CROP, height: CROP }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          }}
          onPointerMove={(e) => {
            const prev = pointers.current.get(e.pointerId)
            if (!prev) return
            const cur = { x: e.clientX, y: e.clientY }
            if (pointers.current.size === 2) {
              const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)![1]
              const before = Math.hypot(prev.x - other.x, prev.y - other.y)
              const after = Math.hypot(cur.x - other.x, cur.y - other.y)
              if (before > 0) zoomTo(zoom * (after / before))
            } else {
              setPos((p) => clamp({ x: p.x + cur.x - prev.x, y: p.y + cur.y - prev.y }))
            }
            pointers.current.set(e.pointerId, cur)
          }}
          onPointerUp={(e) => pointers.current.delete(e.pointerId)}
          onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
          onWheel={(e) => zoomTo(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
        >
          {bmp && url && (
            <img
              src={url}
              alt=""
              draggable={false}
              style={{
                width: bmp.width * scale,
                height: bmp.height * scale,
                left: CROP / 2 - (bmp.width * scale) / 2 + pos.x,
                top: CROP / 2 - (bmp.height * scale) / 2 + pos.y,
              }}
            />
          )}
          <span className="cropper-ring" aria-hidden="true" />
        </div>
        <input className="cropper-zoom" type="range" min={1} max={4} step={0.01} value={zoom} aria-label={tr('Powiększenie')} onChange={(e) => zoomTo(Number(e.target.value))} />
        <p>{tr('Przesuń grafikę, żeby ustawić kadr. Suwak ją powiększa.')}</p>
        <div className="btn-row">
          <button className="btn btn--ghost" onClick={onCancel}>
            {tr('Anuluj')}
          </button>
          <button className="btn" disabled={!bmp} onClick={save}>
            {tr('Zapisz')}
          </button>
        </div>
      </div>
    </div>
  )
}

function IconPicker({ space, run, toast }: { space: Space; run: (p: Promise<unknown>) => Promise<unknown>; toast: Props['toast'] }) {
  const file = useRef<HTMLInputElement>(null)
  const [crop, setCrop] = useState<File | null>(null)
  return (
    <div className="icon-picker">
      <SpaceIcon space={space} size={48} />
      <div className="icon-picker-grid" role="group" aria-label={tr('Ikona przestrzeni')}>
        {EMOJI.map((e) => (
          <button key={e} type="button" aria-pressed={space.icon === e} onClick={() => run(setSpaceIcon(space.id, e))}>
            {e}
          </button>
        ))}
        <button type="button" className="icon-picker-text" onClick={() => file.current?.click()}>
          {tr('Wgraj grafikę')}
        </button>
        {space.icon && (
          <button type="button" className="icon-picker-text" onClick={() => run(setSpaceIcon(space.id, null))}>
            {tr('Domyślna')}
          </button>
        )}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) setCrop(f)
        }}
      />
      {crop && (
        <Cropper
          file={crop}
          onCancel={() => setCrop(null)}
          onError={() => {
            setCrop(null)
            toast(tr('Nie udało się wczytać tej grafiki.'))
          }}
          onDone={(icon) => {
            setCrop(null)
            run(setSpaceIcon(space.id, icon))
          }}
        />
      )}
    </div>
  )
}

type Tab = 'tasks' | 'chat' | 'people'

/** Jedna przestrzeń: zadania do wzięcia, wspólny czat i ludzie. */
function SpaceView({ space, me, toast, onOpenTask }: { space: Space; me: Person; toast: Props['toast']; onOpenTask?: Props['onOpenTask'] }) {
  const tab: Tab = useSocial().tab
  const [taskId, setTaskId] = useState<number | null>(null)
  /** Zadanie, które mam już w swoim planie, otwiera się jak każde moje zadanie; pozostałe w widoku przestrzeni. */
  const openTask = (id: number) => {
    const own = getState().tasks.find((t) => t.spaceTaskId === id)
    if (own && onOpenTask) onOpenTask(own.id)
    else setTaskId(id)
  }
  const setTab = (t: Tab) => {
    setTaskId(null)
    setSpaceTab(t)
  }
  const detail = taskId ? space.tasks.find((t) => t.id === taskId) : null
  const run = (p: Promise<unknown>): Promise<unknown> => p.catch((e) => toast((e as Error).message))
  const others = space.members.filter((m) => m.id !== me.id)
  const dms = others.reduce((n, m) => n + (space.unread[m.id] ?? 0), 0)

  useEffect(() => {
    setChannelVisible(tab === 'chat')
    return () => setChannelVisible(false)
  }, [tab])

  return (
    <>
      {tab === 'tasks' ? (
        <div className="panel-body social-home">
          {detail ? (
            <SpaceTaskDetail key={detail.id} task={detail} space={space} me={me} run={run} toast={toast} onBack={() => setTaskId(null)} />
          ) : (
            <SpaceTasks space={space} me={me} run={run} toast={toast} onOpen={openTask} />
          )}
          {!detail && others.length === 0 && space.inviteCode && (
            <ul className="social-list social-bottom">
              <InviteRow space={space} toast={toast} />
            </ul>
          )}
        </div>
      ) : tab === 'chat' ? (
        <Thread
          view={{ spaceId: space.id, peer: CHANNEL }}
          me={me}
          peer={null}
          space={space}
          toast={toast}
          onOpenTasks={(id) => {
            if (id && onOpenTask && getState().tasks.some((t) => t.spaceTaskId === id)) return openTask(id)
            setTab('tasks')
            if (id && space.tasks.some((t) => t.id === id)) setTaskId(id)
          }}
        />
      ) : (
        <People space={space} me={me} run={run} toast={toast} />
      )}
      <nav className="social-tabs" role="tablist">
        {(
          [
            ['tasks', tr('Zadania'), ListCheck, offeredToMe(space, me.id) || space.tasks.filter((t) => t.status === 'open').length, offeredToMe(space, me.id) > 0],
            ['chat', tr('Czat'), Chat, space.unread[CHANNEL] ?? 0, true],
            ['people', tr('Ludzie'), Users, dms, true],
          ] as const
        ).map(([id, label, Icon, n, alert]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            <span className="social-tab-icon">
              <Icon width={22} height={22} />
              {n > 0 && <span className={alert ? 'social-badge' : 'social-count'}>{n}</span>}
            </span>
            {label}
          </button>
        ))}
      </nav>
    </>
  )
}

/** Jeden wiersz zamiast ramki: kliknięcie kopiuje link z zaproszeniem. */
/** Udostępnia zaproszenie: systemowe „Udostępnij” na telefonie, w innym razie kopiuje link. */
async function shareInvite(space: Space, toast: Props['toast']): Promise<boolean> {
  const url = inviteUrl(space.inviteCode!)
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: tr('Dołącz do „{name}” w Planline', { name: space.name }), url })
      return true
    }
    await navigator.clipboard.writeText(url)
    toast(tr('Link skopiowany - wyślij go osobom, które mają dołączyć.'))
    return true
  } catch (e) {
    if ((e as Error).name !== 'AbortError') toast(tr('Nie udało się skopiować - link znajdziesz w „Edytuj”.'))
    return false
  }
}

function InviteRow({ space, toast }: { space: Space; toast: Props['toast'] }) {
  const [sent, setSent] = useState(false)
  useEffect(() => {
    if (!sent) return
    const id = setTimeout(() => setSent(false), 2400)
    return () => clearTimeout(id)
  }, [sent])
  return (
    <li className={`social-add ${sent ? 'is-sent' : ''}`}>
      <button onClick={async () => (await shareInvite(space, toast)) && setSent(true)}>
        <span className="social-add-faces" aria-hidden="true">
          <i />
          <i />
          <span className="social-hash social-hash--add">{sent ? <Check width={16} height={16} /> : <Plus width={16} height={16} />}</span>
        </span>
        <span className="social-name">
          {sent ? tr('Zaproszenie gotowe') : tr('Zaproś osoby')}
          <small>{sent ? tr('Wyślij link - kto go otworzy, dołączy do przestrzeni.') : tr('Kto dołączy, widzi zadania i bierze je jednym kliknięciem.')}</small>
        </span>
        <Share width={16} height={16} />
      </button>
    </li>
  )
}

/** Krótki film z narracją: czym są przestrzenie i jak z nich korzystać. */
function HowItWorks({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      onClose()
    }
    document.addEventListener('keydown', esc, true)
    return () => document.removeEventListener('keydown', esc, true)
  }, [onClose])
  return createPortal(
    <div className="sheet-backdrop confirm-backdrop how-backdrop" onClick={onClose}>
      <div className="how" role="dialog" aria-modal="true" aria-label={tr('Jak działają przestrzenie')} onClick={(e) => e.stopPropagation()}>
        <header>
          <h3>{tr('Jak działają przestrzenie')}</h3>
          <button className="iconbtn" onClick={onClose} aria-label={tr('Zamknij')}>
            <Close />
          </button>
        </header>
        <HowVideo />
      </div>
    </div>,
    document.body,
  )
}

/** Lista przestrzeni: przycisk od razu otwiera film „Jak to działa”. */
function HomeMenu() {
  const [how, setHow] = useState(false)
  return (
    <>
      <button className="how-btn" onClick={() => setHow(true)}>
        <Play width={15} height={15} /> {tr('Jak to działa?')}
      </button>
      {how && <HowItWorks onClose={() => setHow(false)} />}
    </>
  )
}

/** Trzy kropki w nagłówku przestrzeni: udostępnianie, edycja, usunięcie albo wyjście. */
function SpaceMenu({ space, me, toast }: { space: Space; me: Person; toast: Props['toast'] }) {
  const mine = space.ownerId === me.id
  const [how, setHow] = useState(false)
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [name, setName] = useState(space.name)
  const wrap = useRef<HTMLDivElement>(null)
  const run = (p: Promise<unknown>): Promise<unknown> => p.catch((e) => toast((e as Error).message))

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc, true)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc, true)
    }
  }, [open])

  const pick = (fn: () => void) => () => {
    setOpen(false)
    fn()
  }
  return (
    <div className="menu-wrap" ref={wrap}>
      <button className="iconbtn" onClick={() => setOpen(!open)} aria-label={tr('Więcej')} aria-haspopup="menu" aria-expanded={open}>
        <More />
      </button>
      {open && (
        <div className="menu menu--icons" role="menu">
          {space.inviteCode && (
            <button role="menuitem" onClick={pick(() => shareInvite(space, toast))}>
              <Share width={18} height={18} /> {tr('Udostępnij')}
            </button>
          )}
          {mine && (
            <button
              role="menuitem"
              onClick={pick(() => {
                setName(space.name)
                setEdit(true)
              })}
            >
              <Pencil width={18} height={18} /> {tr('Edytuj')}
            </button>
          )}
          <button role="menuitem" onClick={pick(() => setHow(true))}>
            <Play width={18} height={18} /> {tr('Jak to działa')}
          </button>
          <hr />
          <button role="menuitem" className="menu-danger" onClick={pick(() => setConfirm(true))}>
            <Trash width={18} height={18} /> {mine ? tr('Usuń') : tr('Opuść przestrzeń')}
          </button>
        </div>
      )}

      {how && <HowItWorks onClose={() => setHow(false)} />}
      {edit && (
        <div className="sheet-backdrop confirm-backdrop" onClick={() => setEdit(false)}>
          <div className="confirm space-edit" role="dialog" aria-modal="true" aria-label={tr('Edytuj przestrzeń')} onClick={(e) => e.stopPropagation()}>
            <h3>{tr('Edytuj przestrzeń')}</h3>
            <IconPicker space={space} run={run} toast={toast} />
            <form
              className="social-create"
              onSubmit={(e) => {
                e.preventDefault()
                if (name.trim() && name.trim() !== space.name) run(renameSpace(space.id, name).then(() => toast(tr('Zmieniono nazwę.'))))
              }}
            >
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label={tr('Nazwa przestrzeni')} />
              <button className="btn btn--ghost" disabled={!name.trim() || name.trim() === space.name}>
                {tr('Zmień')}
              </button>
            </form>
            {space.inviteCode && <InviteLink space={space} run={run} toast={toast} />}
            <div className="btn-row">
              <button className="btn" onClick={() => setEdit(false)}>
                {tr('Gotowe')}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirm && (
        <div className="sheet-backdrop confirm-backdrop" onClick={() => setConfirm(false)}>
          <div className="confirm" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{mine ? tr('Usunąć „{name}”?', { name: space.name }) : tr('Opuścić przestrzeń?')}</h3>
            <p>
              {mine
                ? tr('Znikną zadania i rozmowy tej przestrzeni u wszystkich. Zadania już wzięte zostaną w planach osób, które je wzięły.')
                : tr('Stracisz dostęp do zadań i rozmów. Wrócić można tylko z nowym zaproszeniem.')}
            </p>
            <div className="btn-row">
              <button className="btn btn--ghost" onClick={() => setConfirm(false)}>
                {tr('Anuluj')}
              </button>
              <button
                className="btn btn--danger"
                onClick={() => {
                  run(mine ? deleteSpace(space.id) : removeMember(space.id, me.id))
                  setConfirm(false)
                }}
              >
                {mine ? tr('Usuń') : tr('Opuść')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function InviteLink({ space, run, toast }: { space: Space; run: (p: Promise<unknown>) => Promise<unknown>; toast: Props['toast'] }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl(space.inviteCode!))
      toast(tr('Link z zaproszeniem skopiowany.'))
    } catch {
      toast(tr('Nie udało się skopiować - zaznacz link ręcznie.'))
    }
  }
  return (
    <div className="social-invite">
      <input readOnly value={inviteUrl(space.inviteCode!)} onFocus={(e) => e.currentTarget.select()} aria-label={tr('Link z zaproszeniem')} />
      <button className="btn" onClick={copy}>
        <Copy width={16} height={16} /> {tr('Kopiuj link')}
      </button>
      <button
        className="iconbtn"
        onClick={() => run(resetInvite(space.id).then(() => toast(tr('Stary link przestał działać.'))))}
        aria-label={tr('Wygeneruj nowy link')}
        title={tr('Nowy link - stary przestanie działać')}
      >
        <Reset width={18} height={18} />
      </button>
    </div>
  )
}

/** Kto jest w przestrzeni, zaproszenia i ustawienia. */
function People({ space, me, run, toast }: { space: Space; me: Person; run: (p: Promise<unknown>) => Promise<unknown>; toast: Props['toast'] }) {
  const mine = space.ownerId === me.id
  const [confirm, setConfirm] = useState<Person | null>(null)
  const doing = (id: number) => space.tasks.filter((t) => t.assigneeId === id && t.status === 'taken').length
  return (
    <div className="panel-body social-home">
      <ul className="social-list">
        {space.members.map((m) => {
          const n = doing(m.id)
          const self = m.id === me.id
          return (
            <li key={m.id}>
              <button onClick={() => !self && openThread({ spaceId: space.id, peer: m.id })} disabled={self} title={self ? undefined : tr('Napisz do: {name}', { name: m.name })}>
                <Avatar user={m} size={30} />
                <span className="social-name">
                  {m.name}
                  <small>{[self && tr('Ty'), m.id === space.ownerId && tr('właściciel'), n > 0 && tr('robi: {n}', { n })].filter(Boolean).join(' · ')}</small>
                </span>
                <Badge n={space.unread[m.id]} />
              </button>
              {mine && !self && (
                <button className="iconbtn iconbtn--sm social-remove" onClick={() => setConfirm(m)} aria-label={tr('Usuń z przestrzeni: {name}', { name: m.name })}>
                  <Close width={14} height={14} />
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {mine && space.inviteCode && (
        <ul className="social-list social-bottom">
          <InviteRow space={space} toast={toast} />
        </ul>
      )}

      {confirm && (
        <div className="sheet-backdrop confirm-backdrop" onClick={() => setConfirm(null)}>
          <div className="confirm" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{tr('Usunąć {name} z przestrzeni?', { name: first(confirm.name) })}</h3>
            <p>{tr('Ta osoba straci dostęp do przestrzeni. Wzięte już zadania zostaną w jej planie.')}</p>
            <div className="btn-row">
              <button className="btn btn--ghost" onClick={() => setConfirm(null)}>
                {tr('Anuluj')}
              </button>
              <button
                className="btn btn--danger"
                onClick={() => {
                  run(removeMember(space.id, confirm.id))
                  setConfirm(null)
                }}
              >
                {tr('Usuń')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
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
          <p>{tr('Zaloguj się, żeby dołączyć: weźmiesz zadania do swojego planu jednym kliknięciem i pogadacie o szczegółach. Twojego planu nikt nie zobaczy.')}</p>
        </>
      ) : (
        <>
          <h3>{tr('Oddawaj zadania jednym linkiem')}</h3>
          <p>{tr('Wypisz w przestrzeni zadania do zrobienia i wyślij link. Kto dołączy, bierze zadanie do swojego planu - a Ty widzisz, kto co robi i kiedy skończył. Plan każdego zostaje prywatny.')}</p>
        </>
      )}
      {s.status === 'unavailable' ? (
        <p className="social-gate-warn">{tr('Przestrzenie nie są jeszcze włączone na serwerze (brak połączenia z bazą danych).')}</p>
      ) : s.status === 'loading' || busy ? (
        <img src="./logo-loader.gif" alt={tr('Łączę…')} width={72} height={72} />
      ) : (
        <button className="btn btn--google" onClick={login}>
          <GoogleG /> {tr('Zaloguj się przez Google')}
        </button>
      )}
    </div>
  )
}

/** „Biorę”: zadanie przelatuje z panelu do dzisiejszej kolumny planu. */
function take(t: SpaceTask, from: Element | null, run: (p: Promise<unknown>) => Promise<unknown>, toast: Props['toast'], action: 'take' | 'accept' = 'take') {
  const src = from?.getBoundingClientRect()
  const fly = src && matchMedia('(min-width: 960px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches
  // Zadanie pojawia się w planie od razu - chowamy je, zanim przeglądarka je narysuje, i odsłaniamy po locie.
  const animate = (localId: string) => {
    const hide = document.createElement('style')
    if (fly) {
      hide.textContent = `[data-task-id="${localId}"]{visibility:hidden}`
      document.head.appendChild(hide)
    }
    requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(`[data-task-id="${localId}"]`)
      const dst = target?.getBoundingClientRect()
      const land = () => {
        hide.remove()
        if (!target) return
        target.classList.add('task--landed')
        setTimeout(() => target.classList.remove('task--landed'), 1800)
      }
      // lot ma sens tylko, gdy plan widać obok panelu
      if (!fly || !src || !target || !dst?.width) return land()
      const ghost = document.createElement('div')
      ghost.className = 'fly-task'
      ghost.textContent = t.title
      Object.assign(ghost.style, { left: `${src.left}px`, top: `${src.top}px`, width: `${src.width}px` })
      document.body.appendChild(ghost)
      const dx = dst.left - src.left
      const dy = dst.top - src.top
      ghost
        .animate(
          [
            { transform: 'translate(0, 0) scale(1)', width: `${src.width}px` },
            {
              transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(1.04)`,
              width: `${(src.width + dst.width) / 2}px`,
              offset: 0.5,
            },
            { transform: `translate(${dx}px, ${dy}px) scale(1)`, width: `${dst.width}px` },
          ],
          { duration: 650, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
        )
        .finished.finally(() => {
          ghost.remove()
          land()
        })
    })
  }
  run(actOnSpaceTask(t, action, today(), animate).then(() => toast(tr('Dodano do planu: dziś.'))))
}

/** Szczegóły zadania w przestrzeni: nazwa, opis, kto robi. */
/** Komentarze do zadania przestrzeni. Każdy trafia też na wspólny czat jako wiadomość z oznaczeniem zadania. */
export function TaskComments({ space, task, toast }: { space: Space; task: SpaceTask; toast: (msg: string) => void }) {
  const social = useSocial()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    loadChannel(space.id)
  }, [space.id])
  const list = taskComments(social, task)
  const send = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    commentOnTask(task, text)
      .then(() => setText(''))
      .then(() => loadChannel(space.id))
      .catch((err) => toast((err as Error).message))
      .finally(() => setBusy(false))
  }
  return (
    <div className="tcomments">
      <span className="tcomments-head">{tr('Komentarze')}{list.length > 0 && ` · ${list.length}`}</span>
      {list.length > 0 && (
        <ul>
          {list.map((m) => {
            const who = space.members.find((p) => p.id === m.senderId)
            const label = m.mentions.find((x) => x.type === 'task' && x.id === task.id)?.label ?? ''
            const body = m.body.startsWith(`@${label}`) ? m.body.slice(label.length + 1).trim() : m.body
            return (
              <li key={m.id}>
                {who ? <Avatar user={who} size={22} /> : <span className="tcomments-ghost" />}
                <div>
                  <small>
                    <strong>{who ? first(who.name) : tr('Były członek')}</strong> {clock(m.createdAt)}
                  </small>
                  <p>{richText(body)}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <form className="tcomments-form" onSubmit={send}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={tr('Dodaj komentarz…')} aria-label={tr('Komentarz do zadania')} />
        <button className="iconbtn tcomments-send" disabled={!text.trim() || busy} aria-label={tr('Wyślij komentarz')}>
          <ArrowUp width={16} height={16} />
        </button>
      </form>
      <small className="hint">{tr('Komentarz trafia też na czat przestrzeni.')}</small>
    </div>
  )
}

/** Znacznik w szczegółach zadania z planu: z której przestrzeni pochodzi, plus komentarze. */
export function SpaceOrigin({ spaceTaskId, fallback, part, toast }: { spaceTaskId: number; fallback?: string; part: 'badge' | 'comments'; toast: (msg: string) => void }) {
  const social = useSocial()
  const hit = spaceTaskOf(social, spaceTaskId)
  if (part === 'comments') return hit ? <TaskComments space={hit.space} task={hit.task} toast={toast} /> : null
  if (!hit) {
    return fallback ? (
      <div className="origin">
        <span className="social-hash" style={{ width: 28, height: 28 }}>
          <Hash width={15} height={15} />
        </span>
        <span className="origin-text">
          <small>{tr('Zadanie z przestrzeni')}</small>
          <strong>{fallback}</strong>
        </span>
      </div>
    ) : null
  }
  return (
    <button type="button" className="origin" onClick={() => openSpace(hit.space.id, 'tasks')} title={tr('Otwórz przestrzeń')}>
      <SpaceIcon space={hit.space} size={28} />
      <span className="origin-text">
        <small>{tr('Zadanie z przestrzeni')}</small>
        <strong>{hit.space.name}</strong>
      </span>
      <span className="origin-open">{tr('Otwórz')}</span>
    </button>
  )
}

function SpaceTaskDetail({
  task,
  space,
  me,
  run,
  toast,
  onBack,
}: {
  task: SpaceTask
  space: Space
  me: Person
  run: (p: Promise<unknown>) => Promise<unknown>
  toast: Props['toast']
  onBack: () => void
}) {
  const [title, setTitle] = useState(task.title)
  const [notes, setNotes] = useState(task.notes)
  const who = task.assigneeId ? space.members.find((m) => m.id === task.assigneeId) : null
  const author = space.members.find((m) => m.id === task.authorId)
  const own = task.assigneeId === me.id
  const save = () => {
    const patch: { title?: string; notes?: string } = {}
    if (title.trim() && title.trim() !== task.title) patch.title = title.trim()
    if (notes !== task.notes) patch.notes = notes
    if (Object.keys(patch).length) run(editSpaceTask(task, patch))
  }
  const row = useRef<HTMLDivElement>(null)
  return (
    <div className="stask-detail" ref={row}>
      <button className="stask-back" onClick={onBack}>
        <ChevLeft width={16} height={16} /> {tr('Wszystkie zadania')}
      </button>
      <textarea className="stask-detail-title" rows={1} value={title} onChange={(e) => setTitle(e.target.value.replace(/\n/g, ' '))} onBlur={save} maxLength={300} aria-label={tr('Nazwa zadania')} />
      <div className="stask-meta">
        {task.time && (
          <span className="chip chip--accent">
            <Clock width={12} height={12} /> {task.time}
          </span>
        )}
        {task.duration && <span className="chip chip--accent">{formatDuration(task.duration)}</span>}
        <small className="stask-who">
          {who && <Avatar user={who} size={16} />}
          {task.status === 'open'
            ? tr('Czeka na chętnego')
            : `${own ? tr('Ty') : who ? first(who.name) : tr('Ktoś')} · ${task.status === 'done' ? tr('zrobione') : task.status === 'offered' ? tr('czeka na akceptację') : tr('w trakcie')}`}
        </small>
      </div>
      <label className="stask-field">
        <span>{tr('Opis')}</span>
        <textarea className="input notes" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={save} rows={6} maxLength={4000} placeholder={tr('Co dokładnie trzeba zrobić, linki, kontekst…')} />
      </label>
      <small className="hint">
        {tr('Dodane przez: {who}.', { who: author ? author.name : tr('byłego członka') })}{' '}
        {task.status !== 'open' ? tr('Opis widzą wszyscy w przestrzeni; w planie osoby, która wzięła zadanie, zostaje wersja z chwili wzięcia.') : tr('Opis widzą wszyscy w przestrzeni.')}
      </small>
      <TaskComments space={space} task={task} toast={toast} />
      {(task.status === 'open' || (task.status === 'offered' && !own)) && space.members.length > 1 && (
        <div className="stask-field">
          <span>{tr('Przypisz do')}</span>
          <div className="stask-assign">
            {space.members
              .filter((m) => m.id !== me.id)
              .map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="pill"
                  aria-pressed={task.assigneeId === m.id}
                  onClick={() => {
                    save()
                    run(task.assigneeId === m.id ? actOnSpaceTask(task, 'unassign') : assignSpaceTask(task, m.id).then(() => toast(tr('{name} dostanie prośbę o przyjęcie zadania.', { name: first(m.name) }))))
                  }}
                >
                  <Avatar user={m} size={20} /> {first(m.name)}
                </button>
              ))}
          </div>
          {task.status === 'offered' && <small className="hint">{tr('Zadanie trafi do planu tej osoby, gdy je przyjmie. Kliknij ponownie, żeby cofnąć.')}</small>}
        </div>
      )}
      <div className="btn-row">
        {task.status === 'open' && (
          <button
            className="btn"
            onClick={() => {
              save()
              take(task, row.current, run, toast)
            }}
          >
            <Check width={16} height={16} /> {tr('Biorę')}
          </button>
        )}
        {task.status === 'offered' && own && (
          <>
            <button className="btn" onClick={() => take(task, row.current, run, toast, 'accept')}>
              <Check width={16} height={16} /> {tr('Przyjmij')}
            </button>
            <button className="btn btn--ghost" onClick={() => run(actOnSpaceTask(task, 'decline'))}>
              {tr('Odrzuć')}
            </button>
          </>
        )}
        {task.status === 'taken' && own && (
          <button className="btn btn--ghost" onClick={() => run(actOnSpaceTask(task, 'release').then(() => toast(tr('Zadanie wróciło do puli.'))))}>
            {tr('Oddaj')}
          </button>
        )}
        {(task.authorId === me.id || space.ownerId === me.id) && (
          <button className="btn btn--ghost stask-delete" onClick={() => run(actOnSpaceTask(task, 'delete').then(onBack))}>
            <Trash width={16} height={16} /> {tr('Usuń')}
          </button>
        )}
      </div>
    </div>
  )
}

/** Zadania wystawione w przestrzeni: każdy może dodać i każdy może wziąć. */
function SpaceTasks({ space, me, run, toast, onOpen }: { space: Space; me: Person; run: (p: Promise<unknown>) => Promise<unknown>; toast: Props['toast']; onOpen: (id: number) => void }) {
  const [text, setText] = useState('')
  const mine = space.ownerId === me.id
  const forMe = (t: SpaceTask) => Number(t.status === 'offered' && t.assigneeId === me.id)
  const open = space.tasks.filter((t) => t.status !== 'done').sort((a, b) => forMe(b) - forMe(a))
  const done = space.tasks.filter((t) => t.status === 'done')
  // zadania, które pojawiły się po otwarciu listy (moje albo czyjeś), dostają krótki błysk
  const born = useRef<Map<number, number> | null>(null)
  if (!born.current) born.current = new Map(space.tasks.map((t) => [t.id, 0]))
  for (const t of space.tasks) if (!born.current.has(t.id)) born.current.set(t.id, Date.now())
  const isNew = (id: number) => Date.now() - (born.current?.get(id) ?? 0) < 1900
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
      <li key={t.id} className={`stask stask--${t.status} ${t.status === 'offered' && own ? 'stask--mine' : ''} ${isNew(t.id) ? 'is-new' : ''}`}>
        <span className="stask-box" aria-hidden="true">
          {t.status === 'done' && <Check width={13} height={13} />}
        </span>
        <div className="stask-main" role="button" tabIndex={0} onClick={() => onOpen(t.id)} onKeyDown={(e) => e.key === 'Enter' && onOpen(t.id)} title={tr('Otwórz zadanie')}>
          <span className="stask-title">{t.title}</span>
          {t.notes && <span className="stask-notes">{t.notes}</span>}
          <span className="stask-meta">
            {t.time && (
              <span className="chip chip--accent">
                <Clock width={12} height={12} /> {t.time}
              </span>
            )}
            {t.duration && <span className="chip chip--accent">{formatDuration(t.duration)}</span>}
            {t.status === 'open' ? (
              <small>{tr('czeka na chętnego')}</small>
            ) : t.status === 'offered' ? (
              <small className="stask-who stask-who--offered">
                {who && <Avatar user={who} size={16} />}
                {own ? tr('Przypisane Tobie - przyjmujesz?') : `${who ? first(who.name) : tr('Ktoś')} · ${tr('czeka na akceptację')}`}
              </small>
            ) : (
              <small className="stask-who">
                {who && <Avatar user={who} size={16} />}
                {own ? (t.status === 'done' ? tr('Zrobione przez Ciebie') : tr('W Twoim planie')) : `${who ? first(who.name) : tr('Ktoś')} · ${t.status === 'done' ? tr('zrobione') : tr('w trakcie')}`}
              </small>
            )}
          </span>
        </div>
        {t.status === 'open' && (
          <button className="btn stask-take" onClick={(e) => take(t, e.currentTarget.closest('li'), run, toast)}>
            {tr('Biorę')}
          </button>
        )}
        {t.status === 'offered' && own && (
          <>
            <button className="btn stask-take" onClick={(e) => take(t, e.currentTarget.closest('li'), run, toast, 'accept')}>
              {tr('Przyjmij')}
            </button>
            <button className="proposal-link" onClick={() => run(actOnSpaceTask(t, 'decline'))}>
              {tr('Odrzuć')}
            </button>
          </>
        )}
        {t.status === 'taken' && own && (
          <button className="proposal-link" onClick={() => run(actOnSpaceTask(t, 'release').then(() => toast(tr('Zadanie wróciło do puli.'))))}>
            {tr('Oddaj')}
          </button>
        )}
        {(t.authorId === me.id || mine) && (
          <button className="iconbtn iconbtn--sm social-remove" onClick={() => run(actOnSpaceTask(t, 'delete'))} aria-label={tr('Usuń zadanie: {title}', { title: t.title })}>
            <Close width={14} height={14} />
          </button>
        )}
      </li>
    )
  }
  return (
    <div className="stasks">
      <h4>
        {tr('Zadania do wzięcia')}{' '}
        {space.tasks.length > 0 && (
          <small>
            {tr('{done}/{all} zrobione', { done: done.length, all: space.tasks.length })}
          </small>
        )}
      </h4>
      {space.tasks.length > 0 && <ul>{[...open, ...done].map(row)}</ul>}
      <form className="stasks-add" onSubmit={add}>
        <Plus width={16} height={16} />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={space.tasks.length ? tr('Dodaj zadanie') : tr('Dodaj pierwsze zadanie')}
          maxLength={300}
          enterKeyHint="done"
          aria-label={tr('Nowe zadanie w przestrzeni')}
        />
        {text.trim() && (
          <button className="iconbtn iconbtn--sm" aria-label={tr('Dodaj')}>
            <ArrowUp width={16} height={16} />
          </button>
        )}
      </form>
    </div>
  )
}

/** Tekst pola wiadomości z wyróżnionymi wzmiankami (ta sama szerokość znaków co w polu). */
function highlight(text: string, mentions: Mention[]) {
  const sorted = [...mentions].sort((a, b) => b.label.length - a.label.length)
  const out: React.ReactNode[] = []
  let rest = text
  let k = 0
  while (rest && sorted.length) {
    let at = -1
    let hit: Mention | null = null
    for (const x of sorted) {
      const i = rest.indexOf(`@${x.label}`)
      if (i >= 0 && (at < 0 || i < at)) {
        at = i
        hit = x
      }
    }
    if (!hit) break
    if (at) out.push(rest.slice(0, at))
    out.push(
      <mark key={k++} className={`hl hl--${hit.type}`}>
        @{hit.label}
      </mark>,
    )
    rest = rest.slice(at + hit.label.length + 1)
  }
  if (rest) out.push(rest)
  return out
}

/** Treść wiadomości z podświetlonymi wzmiankami. */
function Body({ m, space, meId, onOpenTasks }: { m: Message; space: Space; meId: number; onOpenTasks?: (taskId?: number) => void }) {
  const mentions = [...(m.mentions ?? [])].sort((a, b) => b.label.length - a.label.length)
  if (!mentions.length) return <>{richText(m.body)}</>
  const out: React.ReactNode[] = []
  let rest = m.body
  let k = 0
  while (rest) {
    let at = -1
    let hit: Mention | null = null
    for (const x of mentions) {
      const i = rest.indexOf(`@${x.label}`)
      if (i >= 0 && (at < 0 || i < at)) {
        at = i
        hit = x
      }
    }
    if (!hit) break
    if (at) out.push(...richText(rest.slice(0, at), `t${k++}-`))
    const task = hit.type === 'task' ? space.tasks.find((t) => t.id === hit!.id) : null
    out.push(
      hit.type === 'user' ? (
        (() => {
          const who = space.members.find((p) => p.id === hit!.id)
          return (
            <span key={k++} className={`mention ${who ? 'mention--user' : ''} ${hit.id === meId ? 'mention--me' : ''}`}>
              {who ? <Avatar user={who} size={16} /> : '@'}
              {hit.label}
            </span>
          )
        })()
      ) : (
        <button
          key={k++}
          type="button"
          className={`mention mention--task ${task?.status === 'done' ? 'is-done' : ''}`}
          onClick={() => onOpenTasks?.(task?.id)}
          title={task ? { open: tr('Czeka na chętnego'), offered: tr('Czeka na akceptację'), taken: tr('W trakcie'), done: tr('Zrobione') }[task.status] : tr('Zadanie usunięte')}
        >
          <Check width={12} height={12} /> {hit.label}
        </button>
      ),
    )
    rest = rest.slice(at + hit.label.length + 1)
  }
  if (rest) out.push(...richText(rest, `t${k++}-`))
  return <>{out}</>
}

const Badge = ({ n }: { n?: number }) => (n ? <span className="social-badge">{n > 99 ? '99+' : n}</span> : null)

const FORMATS = [
  { label: tr('Pogrubienie'), mark: <b>B</b>, wrap: '**' },
  { label: tr('Kursywa'), mark: <i>I</i>, wrap: '_' },
  { label: tr('Przekreślenie'), mark: <s>S</s>, wrap: '~~' },
  { label: tr('Lista punktowana'), mark: '•', list: false },
  { label: tr('Lista numerowana'), mark: '1.', list: true },
] as const

function Thread({ view, me, peer, space, toast, onOpenTasks }: { view: ThreadRef; me: Person; peer: Person | null; space: Space; toast: Props['toast']; onOpenTasks?: (taskId?: number) => void }) {
  const s = useSocial()
  const list = messagesOf(s, view)
  const [text, setText] = useState('')
  const [proposing, setProposing] = useState(false)
  const [date, setDate] = useState<ISODate | ''>(today())
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [list?.length])
  // Na telefonie samo wejście w czat nie otwiera klawiatury (przesuwała ekran, zanim było widać rozmowę) - pole łapie fokus dopiero po zmianie trybu.
  const mounted = useRef(false)
  useEffect(() => {
    const first = !mounted.current
    mounted.current = true
    if (first && matchMedia('(pointer: coarse)').matches) return
    input.current?.focus()
  }, [proposing])
  // pole rośnie razem z tekstem (do kilku linii)
  useEffect(() => {
    const el = input.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`
  }, [text])

  const parsed = proposing && text.trim() ? parseInput(text) : null

  // wzmianki: „@” otwiera podpowiedzi osób i zadań z przestrzeni
  const [picked, setPicked] = useState<Mention[]>([])
  const [query, setQuery] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const track = (value: string, caret: number) => {
    const m = proposing ? null : /(?:^|\s)@([^\s@]{0,30})$/.exec(value.slice(0, caret))
    setQuery(m ? m[1].toLowerCase() : null)
    setActive(0)
  }
  const options: Mention[] =
    query === null
      ? []
      : [
          ...space.members.filter((m) => m.id !== me.id && m.name.toLowerCase().includes(query)).map((m) => ({ type: 'user' as const, id: m.id, label: m.name })),
          ...space.tasks.filter((x) => x.status !== 'done' && x.title.toLowerCase().includes(query)).map((x) => ({ type: 'task' as const, id: x.id, label: x.title })),
        ].slice(0, 6)
  const pick = (o: Mention) => {
    const el = input.current
    const caret = el?.selectionStart ?? text.length
    const start = text.slice(0, caret).lastIndexOf('@')
    const next = `${text.slice(0, start)}@${o.label} ${text.slice(caret)}`
    setText(next)
    setPicked((p) => [...p.filter((x) => !(x.type === o.type && x.id === o.id)), o])
    setQuery(null)
    el?.focus()
    // kursor sam ląduje na końcu; poprawiamy go tylko przy wzmiance wstawionej w środek tekstu
    if (text.slice(caret))
      requestAnimationFrame(() => {
        const pos = start + o.label.length + 2
        el?.setSelectionRange(pos, pos)
      })
  }

  const format = (f: (typeof FORMATS)[number]) => {
    const el = input.current
    if (!el) return
    const [next, from, to] = 'wrap' in f ? toggleMark(text, el.selectionStart, el.selectionEnd, f.wrap) : toggleList(text, el.selectionStart, el.selectionEnd, f.list)
    setText(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(from, to)
    })
  }
  const submit = async () => {
    const value = text.trim()
    if (!value) return
    setText('')
    try {
      if (proposing) {
        const p = parseInput(value)
        await proposeTask(view, {
          title: p.title,
          date: date || null,
          time: date ? p.time : null,
          duration: p.duration,
        })
        setProposing(false)
      } else {
        await sendText(view, value, picked)
        setPicked([])
      }
    } catch (e) {
      setText(value)
      toast((e as Error).message)
    }
  }

  let lastDay = ''
  // znaczniki przeczytania: pod ostatnią moją wiadomością i pod ostatnią, którą ktoś już widział
  const seen = space?.seen?.[view.peer] ?? {}
  const readersOf = (id: number) =>
    Object.entries(seen)
      .filter(([uid, last]) => Number(uid) !== me.id && last >= id)
      .map(([uid]) => person(view.spaceId, Number(uid)))
      .filter((p) => !!p)
  const mine = (list ?? []).filter((m) => m.senderId === me.id && m.kind !== 'join')
  const lastOwnId = mine[mine.length - 1]?.id
  const lastReadId = [...mine].reverse().find((m) => readersOf(m.id).length)?.id
  const others = (space?.members.length ?? 1) - 1
  return (
    <>
      <div className="panel-body social-thread">
        {!list ? (
          <img className="social-loading" src="./logo-loader.gif" alt={tr('Wczytuję…')} width={64} height={64} />
        ) : list.length === 0 ? (
          <p className="social-empty">
            {peer ? tr('To początek rozmowy: {name}. Napisz coś albo zaproponuj zadanie.', { name: first(peer.name) }) : tr('Czat widzą wszyscy w przestrzeni. Wpisz @, żeby wywołać osobę albo konkretne zadanie.')}
          </p>
        ) : (
          list.map((m, i) => {
            const day = dayLabel(m.createdAt)
            const showDay = day !== lastDay
            lastDay = day
            const own = m.senderId === me.id
            const sender = person(view.spaceId, m.senderId)
            if (m.kind === 'join')
              return (
                <div key={m.id}>
                  {showDay && <div className="social-day">{day}</div>}
                  <div className="msg-status" title={clock(m.createdAt)}>
                    {tr('{who} dołącza do przestrzeni', { who: sender?.name ?? tr('Nowa osoba') })}
                  </div>
                </div>
              )
            const readers = own && (m.id === lastOwnId || m.id === lastReadId) ? readersOf(m.id) : null
            const grouped = !showDay && i > 0 && list[i - 1].senderId === m.senderId && list[i - 1].kind === 'text' && m.kind === 'text'
            return (
              <div key={m.id}>
                {showDay && <div className="social-day">{day}</div>}
                <div className={`msg ${own ? 'msg--own' : ''} ${grouped ? 'msg--grouped' : ''}`}>
                  {!own && !grouped && view.peer === CHANNEL && <small className="msg-from">{sender?.name ?? tr('Były członek')}</small>}
                  {m.kind === 'task' && m.task ? (
                    <Proposal m={m} own={own} who={own ? (peer ? first(peer.name) : '') : first(sender?.name ?? '')} toast={toast} />
                  ) : (
                    <p className="msg-bubble" title={clock(m.createdAt)}>
                      <Body m={m} space={space} meId={me.id} onOpenTasks={onOpenTasks} />
                    </p>
                  )}
                  {readers && (
                    <small className={`msg-read ${readers.length ? 'is-read' : ''}`}>
                      <Check width={13} height={13} />
                      {readers.length === 0
                        ? tr('Wysłano')
                        : view.peer !== CHANNEL
                          ? tr('Przeczytano')
                          : readers.length >= others
                            ? tr('Przeczytali wszyscy')
                            : tr('Przeczytali: {names}', { names: readers.map((p) => first(p.name)).join(', ') })}
                    </small>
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
              <Plus width={14} height={14} /> {tr('Propozycja zadania')} · {peer ? first(peer.name) : ''}
            </strong>
            <div className="pills">
              {(
                [
                  [tr('Dziś'), today()],
                  [tr('Jutro'), addDays(today(), 1)],
                  [tr('Bez daty'), ''],
                ] as const
              ).map(([label, d]) => (
                <button type="button" key={label} className="pill" aria-pressed={date === d} onClick={() => setDate(d)}>
                  {label}
                </button>
              ))}
              <label className="pill" aria-pressed={!!date && date !== today() && date !== addDays(today(), 1)}>
                <Calendar width={14} height={14} />
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={tr('Inny dzień')} />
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
        {options.length > 0 && (
          <ul className="mention-menu" role="listbox" aria-label={tr('Wzmianki')}>
            {options.map((o, i) => (
              <li key={`${o.type}${o.id}`} role="option" aria-selected={i === active}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)} onMouseEnter={() => setActive(i)}>
                  {o.type === 'user' ? (
                    <Avatar user={space.members.find((m) => m.id === o.id)!} size={22} />
                  ) : (
                    <span className="mention-icon">
                      <Check width={13} height={13} />
                    </span>
                  )}
                  <span className="mention-label">{o.label}</span>
                  <small>{o.type === 'user' ? tr('osoba') : tr('zadanie')}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
          <div className={`composer-field ${peer ? '' : 'composer-field--first'}`}>
          <div className="composer-backdrop" ref={backdrop} aria-hidden="true">
            {highlight(text, proposing ? [] : picked)}
            {'\n'}
          </div>
          <textarea
            ref={input}
            rows={2}
            value={text}
            onChange={(e) => {
              const v = proposing ? e.target.value.replace(/\n/g, ' ') : e.target.value
              setText(v)
              track(v, e.target.selectionStart ?? v.length)
            }}
            onScroll={(e) => backdrop.current && (backdrop.current.scrollTop = e.currentTarget.scrollTop)}
            onKeyDown={(e) => {
              if (!options.length) {
                // Enter wysyła, Shift+Enter robi nową linię
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  submit()
                }
                return
              }
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length)
              } else if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault()
                pick(options[active])
              } else if (e.key === 'Escape') {
                e.preventDefault()
                setQuery(null)
              }
            }}
            onBlur={() => setQuery(null)}
            placeholder={proposing ? tr('np. 13:00 60m Przygotuj ofertę') : tr('Wiadomość · @ osoba lub zadanie')}
            aria-label={proposing ? tr('Nazwa proponowanego zadania') : tr('Wiadomość')}
            maxLength={proposing ? 300 : 4000}
            enterKeyHint="send"
            autoComplete="off"
          />
        </div>
        <div className="composer-bar">
          {peer && (
            <button
              type="button"
              className={`iconbtn social-propose-toggle ${proposing ? 'is-on' : ''}`}
              onClick={() => setProposing(!proposing)}
              aria-pressed={proposing}
              aria-label={tr('Zaproponuj zadanie')}
              title={tr('Zaproponuj zadanie')}
            >
              {proposing ? <Close /> : <Check />}
            </button>
          )}
          {!proposing && (
            <div className="composer-tools" role="toolbar" aria-label={tr('Formatowanie wiadomości')}>
              {FORMATS.map((f) => (
                <button
                  key={f.label}
                  type="button"
                  title={f.label}
                  aria-label={f.label}
                  // zaznaczenie w polu nie może zniknąć po dotknięciu przycisku
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => format(f)}
                >
                  {f.mark}
                </button>
              ))}
            </div>
          )}
          <span className="composer-bar-spacer" />
          <button type="submit" className="quickadd-send" disabled={!text.trim()} aria-label={proposing ? tr('Wyślij propozycję') : tr('Wyślij')}>
            <ArrowUp />
          </button>
        </div>
      </form>
    </>
  )
}

const STATUS: Record<string, string> = {
  accepted: tr('Przyjęte'),
  declined: tr('Odrzucone'),
  done: tr('Ukończone'),
  withdrawn: tr('Wycofane'),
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
      if (action === 'accept') toast(tr('Dodano do planu: {when}.', { when: when(date ?? task.date).toLowerCase() }))
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy(false)
      setPicking(false)
    }
  }
  return (
    <article className={`proposal proposal--${m.status}`}>
      <small className="proposal-label">{own ? `${tr('Twoja propozycja')} · ${who}` : tr('{who} proponuje Ci zadanie', { who })}</small>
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
            <span className="proposal-status">{tr('Czeka na odpowiedź')}</span>
            <button className="proposal-link" disabled={busy} onClick={() => act('withdraw')}>
              {tr('Wycofaj')}
            </button>
          </div>
        ) : picking ? (
          <div className="proposal-actions">
            <input className="input" type="date" autoFocus min={today()} onChange={(e) => e.target.value && act('accept', e.target.value)} aria-label={tr('Dzień, na który przyjmujesz zadanie')} />
            <button className="proposal-link" onClick={() => setPicking(false)}>
              {tr('Anuluj')}
            </button>
          </div>
        ) : (
          <div className="proposal-actions">
            <button className="btn" disabled={busy} onClick={() => act('accept')}>
              <Check width={16} height={16} /> {tr('Przyjmij')}
            </button>
            <button className="btn btn--ghost" disabled={busy} onClick={() => setPicking(true)}>
              {tr('Inny dzień')}
            </button>
            <button className="iconbtn iconbtn--danger" disabled={busy} onClick={() => act('decline')} aria-label={tr('Odrzuć')} title={tr('Odrzuć')}>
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
