import { useSyncExternalStore } from 'react'
import { t as tr } from './i18n'
import { anonId } from './doers/track'
import * as g from './google'
import { plainText } from './chatFormat'
import { notify } from './notify'
import { forgetPush, syncPush } from './push'
import { addProposedTask, getState, subscribeStore } from './store'
import type { ISODate } from './dates'

/**
 * Przestrzenie: czat i propozycje zadań między ludźmi.
 * Serwer nie zna niczyjego planu - przechowuje wyłącznie rozmowy i propozycje.
 */

export interface Person {
  id: number
  name: string
  email: string
  picture: string | null
}
/** Zadanie wystawione w przestrzeni - każdy może je wziąć do swojego planu. */
export interface SpaceTask {
  id: number
  spaceId: number
  authorId: number
  assigneeId: number | null
  title: string
  time: string | null
  duration: number | null
  /** offered = przypisane komuś, czeka na jego akceptację */
  status: 'open' | 'offered' | 'taken' | 'done'
  notes: string
}
export interface Space {
  /** emoji albo data URL małej grafiki; null = domyślny znak */
  icon: string | null
  tasks: SpaceTask[]
  id: number
  name: string
  ownerId: number
  /** tylko właściciel zna link z zaproszeniem */
  inviteCode: string | null
  members: Person[]
  /** nieprzeczytane wg rozmówcy; 0 = wspólny kanał */
  unread: Record<number, number>
  /** wątek (0 = kanał, inaczej id rozmówcy) -> osoba -> id ostatniej przeczytanej wiadomości */
  seen?: Record<number, Record<number, number>>
}
export interface ProposedTask {
  title: string
  date: ISODate | null
  time: string | null
  duration: number | null
}
/** Wzmianka w wiadomości: @osoba albo @zadanie z przestrzeni. */
export interface Mention {
  type: 'user' | 'task'
  id: number
  label: string
}
export type ProposalStatus = 'pending' | 'accepted' | 'declined' | 'done' | 'withdrawn'
export interface Message {
  id: number
  spaceId: number
  senderId: number
  recipientId: number | null
  kind: 'text' | 'task' | 'join'
  body: string
  task: ProposedTask | null
  status: ProposalStatus | null
  mentions: Mention[]
  createdAt: string
}

/** 0 = wspólny kanał przestrzeni, inaczej id rozmówcy */
export const CHANNEL = 0
export interface ThreadRef {
  spaceId: number
  peer: number
}
const key = (t: ThreadRef) => `${t.spaceId}:${t.peer}`

export type SpaceTab = 'tasks' | 'chat' | 'people'
interface SocialState {
  /** off: brak sesji · loading · ready · unavailable: serwer bez bazy */
  status: 'off' | 'loading' | 'ready' | 'unavailable'
  me: Person | null
  spaces: Space[]
  threads: Record<string, Message[]>
  open: boolean
  /** zakładka otwartej przestrzeni */
  tab: SpaceTab
  view: ThreadRef | null
  /** zaproszenie z linku, które czeka na zalogowanie */
  invite: ({ code: string } & Partial<InviteInfo>) | null
}

const SESSION = 'planline:session'
const INVITE = 'planline:invite'
/** Zadanie kliknięte w podglądzie zaproszenia - po zalogowaniu wracamy prosto do niego. */
const WANTED = 'planline:invite-task'
export interface InviteTask {
  id: number
  title: string
  time: string | null
  duration: number | null
  state: 'open' | 'taken' | 'done'
}
export interface InviteInfo {
  name: string
  icon: string | null
  owner: string
  tasks: number
  total: number
  members: number
  messages: number
  list: InviteTask[]
}
/** Gość chce czegoś, co wymaga konta: zapamiętujemy, od czego zaczął. */
export const wantInviteTask = (id: number | null) => (id ? sessionStorage.setItem(WANTED, String(id)) : sessionStorage.removeItem(WANTED))

let state: SocialState = { status: 'off', me: null, spaces: [], threads: {}, open: false, tab: 'tasks', view: null, invite: null }
const listeners = new Set<() => void>()
const set = (patch: Partial<SocialState>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
export const useSocial = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )

export const session = () => localStorage.getItem(SESSION)

export async function api<T>(method: string, url: string, body?: unknown): Promise<T> {
  const token = session()
  const res = await fetch(`/api${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw Object.assign(new Error(data?.error ?? tr('Nie udało się połączyć z serwerem.')), { status: res.status })
  return data as T
}

// --- sesja ---

let socket: WebSocket | null = null
let retry = 0
let retryTimer: ReturnType<typeof setTimeout> | undefined

/** Serwer wie, czy aplikacja jest na wierzchu - wtedy wystarcza dymek, bez powiadomienia push. */
function reportVisible() {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'vis', visible: document.visibilityState === 'visible' }))
}

type PushTarget = { spaceId?: number; peer?: number; tab?: string; taskId?: string; report?: 'week' | 'month'; at?: string }
const openPlanTask = (id: string) => window.dispatchEvent(new CustomEvent('planline:open-task', { detail: id }))
let pendingOpen: PushTarget | null = null
/** Kliknięte powiadomienie prowadzi do rozmowy albo do zadań przestrzeni. */
function openTarget(o: PushTarget | null | undefined) {
  if (o?.taskId) return void openPlanTask(o.taskId)
  if (o?.report) return void window.dispatchEvent(new CustomEvent('planline:open-report', { detail: { kind: o.report, at: o.at } }))
  if (!o?.spaceId) return
  const spaceId = o.spaceId
  if (state.status !== 'ready') return void (pendingOpen = o)
  if (!state.spaces.some((s) => s.id === spaceId)) return
  if (o.tab === 'tasks') openSpace(spaceId, 'tasks')
  else if (o.peer) openThread({ spaceId, peer: o.peer })
  else openSpace(spaceId, 'chat')
}

function connectSocket() {
  const token = session()
  if (!token || socket) return
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?token=${encodeURIComponent(token)}`)
  socket = ws
  ws.onopen = () => {
    reportVisible()
    // po przerwie w połączeniu mogły przyjść wiadomości - odświeżamy stan
    if (retry) refresh().then(() => state.view && loadThread(state.view))
    // plan też mógł się zmienić na innym urządzeniu, gdy nie było połączenia
    if (retry) planHandler?.()
    retry = 0
  }
  ws.onmessage = (e) => {
    try {
      onEvent(JSON.parse(e.data))
    } catch {
      /* ignorujemy nieczytelne ramki */
    }
  }
  ws.onclose = () => {
    if (socket === ws) socket = null
    if (!session()) return
    retry++
    retryTimer = setTimeout(connectSocket, Math.min(30_000, 1000 * 2 ** retry))
  }
}

function dropSession() {
  localStorage.removeItem(SESSION)
  clearTimeout(retryTimer)
  socket?.close()
  socket = null
  set({ status: 'off', me: null, spaces: [], threads: {}, view: null })
}

async function refresh() {
  try {
    const data = await api<{ user: Person; spaces: Space[] }>('GET', '/me')
    set({ status: 'ready', me: data.user, spaces: data.spaces })
  } catch (e) {
    const status = (e as { status?: number }).status
    if (status === 401) dropSession()
    else if (status === 503) set({ status: 'unavailable' })
    throw e
  }
}

async function start() {
  set({ status: 'loading' })
  await refresh()
  connectSocket()
  void syncPush()
  if (pendingOpen) {
    const o = pendingOpen
    pendingOpen = null
    openTarget(o)
  }
  // łączy konto z losowym identyfikatorem tej przeglądarki (historia zakupów w panelu administratora)
  void api('POST', '/me/aid', { aid: anonId() }).catch(() => {})
  await acceptInvite()
}

/** Wymienia logowanie Google na sesję Planline. Wymaga ważnego tokenu Google (zaraz po zalogowaniu). */
export async function connectSocial() {
  const accessToken = g.accessToken()
  if (!accessToken) throw new Error(tr('Zaloguj się przez Google, aby korzystać z przestrzeni.'))
  set({ status: 'loading' })
  try {
    const { token } = await api<{ token: string }>('POST', '/auth/google', { accessToken })
    localStorage.setItem(SESSION, token)
    await start()
  } catch (e) {
    if ((e as { status?: number }).status === 503) set({ status: 'unavailable' })
    else if (state.status === 'loading') set({ status: 'off' })
    throw e
  }
}

/** Sesja wydana przez serwer razem z logowaniem Google (logowanie kodem). */
export async function adoptSession(token: string) {
  // poprzednia sesja tego urządzenia nie jest już potrzebna
  if (session() && session() !== token) api('POST', '/auth/logout').catch(() => {})
  clearTimeout(retryTimer)
  socket?.close()
  socket = null
  localStorage.setItem(SESSION, token)
  await start()
}

export function disconnectSocial() {
  // najpierw odpinamy powiadomienia tego urządzenia - po wylogowaniu serwer już by tego nie przyjął
  const token = session()
  if (token) void forgetPush(token)
  dropSession()
}

/** Uruchamiane raz przy starcie aplikacji. */
export async function initSocial() {
  const params = new URLSearchParams(location.search)
  const code = params.get('join')
  if (code) {
    sessionStorage.setItem(INVITE, code)
    params.delete('join')
    history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : ''))
  }
  // wejście z powiadomienia: ?open=<przestrzeń>.<rozmówca albo tasks>
  const [sid, rest] = (params.get('open') ?? '').split('.')
  if (Number(sid)) {
    pendingOpen = rest === 'tasks' ? { spaceId: Number(sid), tab: 'tasks' } : { spaceId: Number(sid), peer: Number(rest) || 0 }
    params.delete('open')
    history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : ''))
  }
  document.addEventListener('visibilitychange', reportVisible)
  // potwierdzamy co chwilę: uśpiony telefon przestaje, więc serwer wie, że trzeba wysłać powiadomienie
  setInterval(() => document.visibilityState === 'visible' && reportVisible(), 20_000)
  navigator.serviceWorker?.addEventListener('message', (e) => openTarget((e.data as { open?: PushTarget } | null)?.open))
  const pending = sessionStorage.getItem(INVITE)
  if (pending) {
    set({ invite: { code: pending }, open: true })
    api<InviteInfo>('GET', `/invites/${encodeURIComponent(pending)}`)
      .then((info) => state.invite?.code === pending && set({ invite: { code: pending, ...info } }))
      .catch(() => {})
  }
  try {
    if (import.meta.env.DEV && params.get('devuser')) {
      // tylko w trybie deweloperskim: logowanie bez Google do testów
      const { token } = await api<{ token: string }>('POST', '/auth/dev', { email: params.get('devuser'), name: params.get('devname') })
      localStorage.setItem(SESSION, token)
    }
    if (session()) await start()
    else if (g.accessToken()) await connectSocial()
  } catch {
    /* brak serwera albo sesji - panel pokaże odpowiedni stan */
  }
}

async function acceptInvite() {
  const code = sessionStorage.getItem(INVITE)
  if (!code) return
  sessionStorage.removeItem(INVITE)
  try {
    const { spaceId } = await api<{ spaceId: number }>('POST', '/spaces/join', { code })
    await refresh()
    set({ invite: null })
    // kto wszedł przez konkretne zadanie, ląduje przy zadaniach; pozostali na czacie
    if (sessionStorage.getItem(WANTED)) openSpace(spaceId, 'tasks')
    else openThread({ spaceId, peer: CHANNEL })
    sessionStorage.removeItem(WANTED)
  } catch (e) {
    set({ invite: null })
    notify((e as Error).message)
  }
}

// --- zdarzenia na żywo ---

const threadOf = (m: Message, me: number): ThreadRef => ({
  spaceId: m.spaceId,
  peer: m.recipientId === null ? CHANNEL : m.senderId === me ? m.recipientId : m.senderId,
})
/** Czat przestrzeni jest widoczny tylko na swojej zakładce - dopiero wtedy wiadomości liczą się jako przeczytane. */
let channelVisible = false
export function setChannelVisible(v: boolean) {
  channelVisible = v
  const t = state.view
  const list = t && state.threads[key(t)]
  if (v && t && list?.length && watching(t)) markRead(t, list[list.length - 1].id)
}
const watching = (t: ThreadRef) => (t.peer !== CHANNEL || channelVisible) && state.open && state.view !== null && key(state.view) === key(t) && document.visibilityState === 'visible'

let planHandler: (() => void) | null = null
/** Wywoływane, gdy plan zmienił się na innym urządzeniu tego konta. */
export const onPlanChange = (fn: () => void) => void (planHandler = fn)
export const subscribeSocial = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const socialState = () => state

function onEvent(ev: { type: string; message?: Message; action?: string; actorId?: number; task?: SpaceTask; name?: string; spaceId?: number; userId?: number; peer?: number; lastId?: number }) {
  if (ev.type === 'plan') return planHandler?.()
  if (ev.type === 'refresh') return void refresh().catch(() => {})
  if (ev.type === 'remind') {
    const r = ev as unknown as { taskId: string; title: string; time: string; lead: number }
    const when = r.lead ? tr('za {n} min', { n: r.lead }) : tr('teraz')
    return notify(r.title, () => openPlanTask(r.taskId), { title: tr('Przypomnienie · {time} ({when})', { time: r.time, when }), icon: 'bell' })
  }
  if (ev.type === 'read') {
    if (!state.me || !ev.spaceId || !ev.userId) return
    // moje drugie urządzenie doczytało rozmowę - tu też znika licznik
    if (ev.userId === state.me.id) return bumpUnread({ spaceId: ev.spaceId, peer: ev.peer ?? CHANNEL }, 0)
    const thread = ev.peer ? ev.userId : CHANNEL
    return set({
      spaces: state.spaces.map((s) => {
        if (s.id !== ev.spaceId) return s
        const now = s.seen?.[thread]?.[ev.userId!] ?? 0
        return { ...s, seen: { ...s.seen, [thread]: { ...s.seen?.[thread], [ev.userId!]: Math.max(now, ev.lastId ?? 0) } } }
      }),
    })
  }
  if (ev.type === 'spacetask') {
    const t = ev.task
    // autor dowiaduje się, kto wziął i kto skończył jego zadanie
    if (t && state.me && ev.actorId !== state.me.id && t.authorId === state.me.id) {
      const who = person(t.spaceId, ev.actorId ?? null)?.name.split(' ')[0] ?? tr('Ktoś')
      const what = { take: tr('bierze'), release: tr('oddaje'), accept: tr('przyjmuje'), decline: tr('nie bierze') }[ev.action as string]
      if (what) notify(`${who} ${what}: ${t.title}`, () => openSpace(t.spaceId, 'tasks'))
    }
    if (t && state.me && ev.actorId !== state.me.id && ev.action === 'assign' && t.assigneeId === state.me.id) {
      const who = person(t.spaceId, ev.actorId ?? null)?.name.split(' ')[0] ?? tr('Ktoś')
      notify(tr('{who} przypisuje Ci zadanie: {title}', { who, title: t.title }), () => openSpace(t.spaceId, 'tasks'))
    }
    // ukończone zadanie widzą wszyscy w przestrzeni
    if (t && state.me && ev.actorId !== state.me.id && ev.action === 'done') {
      const who = person(t.spaceId, ev.actorId ?? null)?.name.split(' ')[0] ?? tr('Ktoś')
      notify(tr('✓ {who} ma zrobione: {title}', { who, title: t.title }), () => openSpace(t.spaceId, 'tasks'))
    }
    return void refresh().catch(() => {})
  }
  const m = ev.message
  if (!m || !state.me) return
  const t = threadOf(m, state.me.id)
  const k = key(t)
  const list = state.threads[k]
  if (ev.type === 'message') {
    if (list && !list.some((x) => x.id === m.id)) set({ threads: { ...state.threads, [k]: [...list, m] } })
    if (m.senderId === state.me.id) return
    const where = state.spaces.find((s) => s.id === m.spaceId)?.name
    if (m.kind === 'join') {
      // lista osób dojdzie osobnym odświeżeniem, więc imię przychodzi razem ze zdarzeniem
      const who = (ev.name ?? person(m.spaceId, m.senderId)?.name ?? tr('Ktoś')).split(' ')[0]
      if (watching(t)) markRead(t, m.id)
      else notify(tr('{who} dołącza do przestrzeni', { who }), () => openSpace(m.spaceId, 'chat'), { title: where, icon: 'spaces' })
      return
    }
    if (watching(t)) markRead(t, m.id)
    else {
      bumpUnread(t, 1)
      // nowa wiadomość pokazuje się w głównym widoku, z przejściem do rozmowy
      const who = person(m.spaceId, m.senderId)?.name.split(' ')[0] ?? tr('Ktoś')
      const mentioned = m.mentions?.some((x) => x.type === 'user' && x.id === state.me!.id)
      const text = m.kind === 'task' ? tr('proponuje Ci zadanie: {title}', { title: m.task?.title ?? '' }) : plainText(m.body).length > 80 ? `${plainText(m.body).slice(0, 80)}…` : plainText(m.body)
      const title = mentioned ? tr('{who} wspomina o Tobie', { who }) : t.peer === CHANNEL && where ? tr('{who} w „{where}”', { who, where }) : who
      notify(text, () => (t.peer === CHANNEL ? openSpace(t.spaceId, 'chat') : openThread(t)), { title, icon: 'chat' })
    }
  } else if (ev.type === 'update') {
    if (list) set({ threads: { ...state.threads, [k]: list.map((x) => (x.id === m.id ? m : x)) } })
    // nadawca dowiaduje się, co stało się z jego propozycją
    if (m.senderId === state.me.id && m.task && !watching(t)) {
      const who = person(m.spaceId, m.recipientId)?.name.split(' ')[0] ?? tr('Ktoś')
      const what = { accepted: tr('przyjął(-ęła)'), declined: tr('odrzucił(a)'), done: tr('ukończył(a)') }[m.status as string]
      if (what) notify(`${who} ${what}: ${m.task.title}`)
    }
  }
}

function bumpUnread(t: ThreadRef, by: number) {
  set({
    spaces: state.spaces.map((s) => (s.id === t.spaceId ? { ...s, unread: { ...s.unread, [t.peer]: by ? (s.unread[t.peer] ?? 0) + by : 0 } } : s)),
  })
}

function markRead(t: ThreadRef, lastId: number) {
  bumpUnread(t, 0)
  api('POST', '/read', { spaceId: t.spaceId, peer: t.peer, lastId }).catch(() => {})
}

// --- akcje ---

export const person = (spaceId: number, id: number | null) => state.spaces.find((s) => s.id === spaceId)?.members.find((m) => m.id === id)
export const offeredToMe = (sp: Space, meId: number | undefined) => sp.tasks.filter((t) => t.status === 'offered' && t.assigneeId === meId).length
/** Licznik na przycisku przestrzeni: nieprzeczytane wiadomości i zadania czekające na moją akceptację. */
export const totalUnread = (s: SocialState) => s.spaces.reduce((sum, sp) => sum + Object.values(sp.unread).reduce((a, b) => a + b, 0) + offeredToMe(sp, s.me?.id), 0)

export const openSocial = () => set({ open: true })
export const setSpaceTab = (tab: SpaceTab) => set({ tab })
/** Otwiera przestrzeń na wybranej zakładce - np. z powiadomienia. */
export const openSpace = (spaceId: number, tab: SpaceTab) => {
  set({ tab })
  openThread({ spaceId, peer: CHANNEL })
}
export const closeSocial = () => set({ open: false })
export const closeThread = () => set({ view: null })

async function loadThread(t: ThreadRef) {
  const list = await api<Message[]>('GET', `/spaces/${t.spaceId}/messages?peer=${t.peer}`)
  set({ threads: { ...state.threads, [key(t)]: list } })
  if (list.length && watching(t)) markRead(t, list[list.length - 1].id)
}

export function openThread(t: ThreadRef) {
  set({ open: true, view: t })
  loadThread(t).catch((e) => notify((e as Error).message))
}

export const messagesOf = (s: SocialState, t: ThreadRef) => s.threads[key(t)]

const post = (t: ThreadRef, body: object) => api<Message>('POST', `/spaces/${t.spaceId}/messages`, { peer: t.peer, ...body })

export const sendText = (t: ThreadRef, body: string, mentions: Mention[] = []) => post(t, { body, mentions: mentions.filter((m) => body.includes(`@${m.label}`)) })

/** Komentarz do zadania to zwykła wiadomość na czacie przestrzeni z oznaczeniem tego zadania. */
export const commentOnTask = (t: SpaceTask, text: string) =>
  sendText({ spaceId: t.spaceId, peer: CHANNEL }, `@${t.title} ${text.trim()}`, [{ type: 'task', id: t.id, label: t.title }])
export const loadChannel = (spaceId: number) => loadThread({ spaceId, peer: CHANNEL }).catch(() => {})
export const taskComments = (s: SocialState, t: SpaceTask) =>
  (messagesOf(s, { spaceId: t.spaceId, peer: CHANNEL }) ?? []).filter((m) => m.kind === 'text' && m.mentions?.some((x) => x.type === 'task' && x.id === t.id))
/** Zadanie przestrzeni (i jego przestrzeń), z którego pochodzi zadanie w planie. */
export function spaceTaskOf(s: SocialState, spaceTaskId: number | undefined) {
  if (!spaceTaskId) return null
  for (const space of s.spaces) {
    const task = space.tasks.find((t) => t.id === spaceTaskId)
    if (task) return { space, task }
  }
  return null
}
export const proposeTask = (t: ThreadRef, task: ProposedTask) => post(t, { kind: 'task', task })

/** Odpowiedź na propozycję. Przyjęcie dodaje zadanie do planu odbiorcy - lokalnie, jak każde inne. */
export async function respond(m: Message, action: 'accept' | 'decline' | 'withdraw', date?: ISODate) {
  const updated = await api<Message>('POST', `/messages/${m.id}/status`, { action, date })
  if (action === 'accept' && updated.task) {
    addProposedTask({ ...updated.task, proposalId: m.id, proposedBy: person(m.spaceId, m.senderId)?.name ?? '' })
  }
}

export async function addSpaceTask(spaceId: number, task: { title: string; time: string | null; duration: number | null }) {
  await api('POST', `/spaces/${spaceId}/tasks`, task)
  await refresh()
}
/** Wzięcie zadania dodaje je do planu biorącego - lokalnie, na dziś. */
export async function assignSpaceTask(t: SpaceTask, assigneeId: number) {
  await api('POST', `/space-tasks/${t.id}`, { action: 'assign', assigneeId })
  await refresh()
}
export async function actOnSpaceTask(t: SpaceTask, action: 'take' | 'accept' | 'decline' | 'unassign' | 'release' | 'delete', date?: ISODate | null, onAdded?: (localId: string) => void) {
  const updated = await api<SpaceTask>('POST', `/space-tasks/${t.id}`, { action })
  let localId: string | null = null
  if (action === 'take' || action === 'accept') {
    localId = addProposedTask({ title: updated.title, date: date ?? null, time: updated.time, duration: updated.duration, notes: updated.notes, spaceTaskId: t.id, proposedBy: state.spaces.find((s) => s.id === t.spaceId)?.name ?? '' })
    spaceReported.set(t.id, false)
    if (localId) onAdded?.(localId)
  } else if (action === 'release' || action === 'delete') spaceReported.delete(t.id)
  await refresh()
  return localId
}
export async function editSpaceTask(t: SpaceTask, patch: { title?: string; notes?: string }) {
  await api('PATCH', `/space-tasks/${t.id}`, patch)
  await refresh()
}

export async function createSpace(name: string) {
  const { spaceId } = await api<{ spaceId: number }>('POST', '/spaces', { name })
  await refresh()
  openThread({ spaceId, peer: CHANNEL })
}
export async function deleteSpace(id: number) {
  await api('DELETE', `/spaces/${id}`)
  if (state.view?.spaceId === id) set({ view: null })
  await refresh()
}
export async function setSpaceIcon(id: number, icon: string | null) {
  await api('PATCH', `/spaces/${id}`, { icon })
  await refresh()
}
export async function renameSpace(id: number, name: string) {
  await api('PATCH', `/spaces/${id}`, { name })
  await refresh()
}
export async function resetInvite(id: number) {
  await api('POST', `/spaces/${id}/invite`)
  await refresh()
}
export async function removeMember(spaceId: number, userId: number) {
  await api('DELETE', `/spaces/${spaceId}/members/${userId}`)
  if (state.view?.spaceId === spaceId && (state.view.peer === userId || userId === state.me?.id)) set({ view: null })
  await refresh()
}
/** Adres w zaproszeniu: własna domena zamiast technicznego adresu hostingu, pod którym działa ta sama aplikacja. */
const publicOrigin = () => {
  const set = (import.meta.env.VITE_PUBLIC_URL ?? '').trim().replace(/\/$/, '')
  if (set) return set
  return location.hostname.endsWith('.railway.app') ? 'https://planline.com' : location.origin
}
export const inviteUrl = (code: string) => `${publicOrigin()}${location.pathname}?join=${code}`

// --- ukończenie przyjętego zadania wraca do proponującego ---

const reported = new Map<number, boolean>()
const spaceReported = new Map<number, boolean>()
/** Zadania przestrzeni usunięte z planu - po „Cofnij” bierzemy je z powrotem. */
const released = new Set<number>()
let trackedFor: string | undefined
subscribeStore(() => {
  if (state.status !== 'ready') return
  const email = getState().settings.user?.email ?? ''
  if (email !== trackedFor) {
    // inne konto = inna lista zadań; to nie jest usuwanie
    reported.clear()
    spaceReported.clear()
    released.clear()
    trackProposals()
    return
  }
  const present = new Set<number>()
  for (const t of getState().tasks) {
    if (t.spaceTaskId) {
      present.add(t.spaceTaskId)
      const before = spaceReported.get(t.spaceTaskId)
      spaceReported.set(t.spaceTaskId, t.done)
      if (before === undefined && released.delete(t.spaceTaskId)) {
        api('POST', `/space-tasks/${t.spaceTaskId}`, { action: 'take' }).then(refresh, () => {})
      } else if (before !== undefined && before !== t.done) {
        api('POST', `/space-tasks/${t.spaceTaskId}`, { action: t.done ? 'done' : 'undone' }).catch(() => {})
      }
    }
    if (!t.proposalId) continue
    const before = reported.get(t.proposalId)
    reported.set(t.proposalId, t.done)
    if (before !== undefined && before !== t.done) {
      api('POST', `/messages/${t.proposalId}/status`, { action: t.done ? 'done' : 'undone' }).catch(() => {})
    }
  }
  // usunięte z planu niezrobione zadanie wraca do puli przestrzeni
  for (const [id, done] of spaceReported) {
    if (present.has(id)) continue
    spaceReported.delete(id)
    if (done) continue
    released.add(id)
    api('POST', `/space-tasks/${id}`, { action: 'release' }).then(refresh, () => {})
  }
})
/** Zapamiętuje stan zadań z propozycji, żeby wychwycić późniejsze zmiany. */
export function trackProposals() {
  trackedFor = getState().settings.user?.email ?? ''
  for (const t of getState().tasks) {
    if (t.proposalId) reported.set(t.proposalId, t.done)
    if (t.spaceTaskId) spaceReported.set(t.spaceTaskId, t.done)
  }
}

// po powrocie do karty oznaczamy otwartą rozmowę jako przeczytaną
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    const v = state.view
    const list = v && state.threads[key(v)]
    if (v && list?.length && watching(v)) markRead(v, list[list.length - 1].id)
  })
}

/** Nagłówek zaproszenia - z liczbą zadań, które czekają na chętnych. */
export const inviteTitle = (i: { owner?: string; tasks?: number }) => {
  const who = i.owner ? i.owner.split(' ')[0] : tr('Ktoś')
  if (!i.tasks) return tr('{who} zaprasza Cię do swojej przestrzeni', { who })
  return i.tasks === 1 ? tr('{who} zaprasza Cię do realizacji 1 zadania', { who }) : tr('{who} zaprasza Cię do realizacji {n} zadań', { who, n: i.tasks })
}
