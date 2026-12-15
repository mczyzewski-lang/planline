import { getLang, t } from './i18n'
import { api, session } from './social'
import { getState, updateTask, type TaskFile } from './store'

/**
 * Pliki przy zadaniach. Plik trafia do pamięci przeglądarki (IndexedDB), a po zalogowaniu także na serwer,
 * żeby był dostępny na innych urządzeniach tego konta. W zadaniu zapisujemy tylko opis pliku.
 */
export const MAX_FILE = 10 * 1024 * 1024
export const MAX_FILES = 10
const PENDING = 'planline:files-pending'

let dbp: Promise<IDBDatabase> | null = null
const db = () =>
  (dbp ??= new Promise((resolve, reject) => {
    const open = indexedDB.open('planline-files', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('files')
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  }))

async function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db()
  return new Promise((resolve, reject) => {
    const req = run(d.transaction('files', mode).objectStore('files'))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const pending = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(PENDING) ?? '[]')
  } catch {
    return []
  }
}
const setPending = (ids: string[]) => localStorage.setItem(PENDING, JSON.stringify(ids))

const metaOf = (id: string) => getState().tasks.flatMap((t) => t.files ?? []).find((f) => f.id === id)

/** Stan wysyłki plików na serwer - tylko w pamięci, do paska postępu przy pliku. */
export type UploadState = { status: 'queued' } | { status: 'sending'; progress: number } | { status: 'failed'; reason: string }
let uploads: Record<string, UploadState> = {}
const watchers = new Set<() => void>()
const setUpload = (id: string, next: UploadState | null) => {
  const { [id]: _old, ...rest } = uploads
  uploads = next ? { ...rest, [id]: next } : rest
  watchers.forEach((w) => w())
}
export const subscribeUploads = (w: () => void) => {
  watchers.add(w)
  return () => void watchers.delete(w)
}
export const getUploads = () => uploads

/** Wysyła plik i zgłasza postęp; zwraca kod odpowiedzi serwera. */
function send(id: string, blob: Blob, headers: Record<string, string>): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', `/api/files/${id}`)
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v)
    xhr.upload.onprogress = (e) => e.lengthComputable && setUpload(id, { status: 'sending', progress: e.loaded / e.total })
    xhr.onload = () => resolve({ status: xhr.status, text: xhr.responseText })
    xhr.onerror = xhr.onabort = xhr.ontimeout = () => reject(new Error('sieć'))
    xhr.send(blob)
  })
}

async function upload(id: string): Promise<boolean> {
  const token = session()
  const meta = metaOf(id)
  if (!meta) return true // plik zdjęto z zadania, zanim poszedł na serwer
  if (!token) return false
  const blob = await store<Blob | undefined>('readonly', (s) => s.get(id))
  if (!blob) return true
  setUpload(id, { status: 'sending', progress: 0 })
  let res: { status: number; text: string }
  try {
    res = await send(id, blob, { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${token}`, 'X-File-Name': encodeURIComponent(meta.name), 'X-File-Type': meta.type })
  } catch (err) {
    // brak sieci - plik zostaje w kolejce i pójdzie przy następnej okazji
    setUpload(id, null)
    throw err
  }
  const ok = res.status >= 200 && res.status < 300
  // 4xx (np. brak miejsca) nie naprawi się samo - nie ponawiamy w kółko
  const final = !ok && res.status >= 400 && res.status < 500 && res.status !== 401
  let reason = t('Nie udało się wysłać pliku.')
  try {
    reason = JSON.parse(res.text).error || reason
  } catch {
    /* odpowiedź bez opisu błędu */
  }
  setUpload(id, final ? { status: 'failed', reason } : null)
  return ok || final
}

let flushing = false
/** Wysyła na serwer pliki, które czekają (dodane bez sieci albo przed zalogowaniem). */
export async function flushUploads() {
  if (flushing || !session()) return
  flushing = true
  try {
    // pliki czekające w kolejce też mają swój stan, żeby było widać, że jeszcze nie poszły
    for (const id of pending()) if (!uploads[id]) setUpload(id, { status: 'queued' })
    for (const id of pending()) {
      const done = await upload(id).catch(() => false)
      if (done) setPending(pending().filter((p) => p !== id))
      if (uploads[id]?.status === 'queued') setUpload(id, null)
    }
  } finally {
    flushing = false
  }
}

/** Dodaje pliki do zadania; zwraca komunikat, jeśli czegoś nie dało się dodać. */
export async function addFiles(taskId: string, list: File[]): Promise<string | null> {
  let problem: string | null = null
  for (const file of list) {
    const task = getState().tasks.find((t) => t.id === taskId)
    if (!task) break
    const files = task.files ?? []
    if (files.length >= MAX_FILES) {
      problem = t('Do zadania można dodać najwyżej {n} plików.', { n: MAX_FILES })
      break
    }
    if (file.size > MAX_FILE) {
      problem = t('„{name}” ma ponad 10 MB - tak dużego pliku nie da się dodać.', { name: file.name })
      continue
    }
    const meta: TaskFile = { id: crypto.randomUUID(), name: file.name.slice(0, 200), size: file.size, type: file.type || 'application/octet-stream' }
    try {
      await store('readwrite', (s) => s.put(file, meta.id))
    } catch {
      problem = t('Przeglądarka nie pozwoliła zapisać pliku (brak miejsca albo tryb prywatny).')
      continue
    }
    updateTask(taskId, { files: [...files, meta] })
    setPending([...pending(), meta.id])
  }
  void flushUploads()
  return problem
}

export async function removeFile(taskId: string, id: string) {
  const task = getState().tasks.find((t) => t.id === taskId)
  if (task) updateTask(taskId, { files: (task.files ?? []).filter((f) => f.id !== id) })
  setPending(pending().filter((p) => p !== id))
  setUpload(id, null)
  await store('readwrite', (s) => s.delete(id)).catch(() => {})
  if (session()) await api('DELETE', `/files/${id}`).catch(() => {})
}

/** Treść pliku: z pamięci przeglądarki, a gdy jej tu nie ma - z serwera (plik dodany na innym urządzeniu). */
export async function fileBlob(meta: TaskFile): Promise<Blob> {
  const local = await store<Blob | undefined>('readonly', (s) => s.get(meta.id)).catch(() => undefined)
  if (local) return local
  const token = session()
  if (!token) throw new Error(t('Tego pliku nie ma na tym urządzeniu. Zaloguj się, żeby go pobrać.'))
  const res = await fetch(`/api/files/${meta.id}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(res.status === 404 ? t('Plik nie został jeszcze wysłany z urządzenia, na którym go dodano.') : t('Nie udało się pobrać pliku.'))
  const blob = new Blob([await res.arrayBuffer()], { type: meta.type })
  await store('readwrite', (s) => s.put(blob, meta.id)).catch(() => {})
  return blob
}

/** Otwiera plik (zapisuje go przez przeglądarkę pod właściwą nazwą). */
export async function openFile(meta: TaskFile) {
  const url = URL.createObjectURL(await fileBlob(meta))
  const a = document.createElement('a')
  a.href = url
  a.download = meta.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', getLang() === 'en' ? '.' : ',')} MB`)

/** Rodzaj pliku do ikony: krótka etykieta i kolor. */
export function fileKind(meta: { name: string; type: string }): { label: string; tone: string } {
  const ext = (meta.name.match(/\.([a-z0-9]{1,5})$/i)?.[1] ?? '').toLowerCase()
  const mime = meta.type
  if (ext === 'pdf' || mime === 'application/pdf') return { label: 'PDF', tone: 'red' }
  if (['xls', 'xlsx', 'xlsm', 'csv', 'ods', 'numbers'].includes(ext)) return { label: ext === 'csv' ? 'CSV' : 'XLS', tone: 'green' }
  if (['doc', 'docx', 'odt', 'rtf', 'pages'].includes(ext)) return { label: 'DOC', tone: 'blue' }
  if (['ppt', 'pptx', 'odp', 'key'].includes(ext)) return { label: 'PPT', tone: 'orange' }
  if (['zip', 'rar', '7z', 'gz', 'tar'].includes(ext)) return { label: 'ZIP', tone: 'gray' }
  if (mime.startsWith('image/')) return { label: (ext || 'IMG').toUpperCase().slice(0, 4), tone: 'violet' }
  if (mime.startsWith('video/')) return { label: t('WIDEO'), tone: 'violet' }
  if (mime.startsWith('audio/')) return { label: 'AUDIO', tone: 'violet' }
  if (['txt', 'md'].includes(ext) || mime.startsWith('text/')) return { label: 'TXT', tone: 'gray' }
  return { label: ext ? ext.toUpperCase().slice(0, 4) : t('PLIK'), tone: 'gray' }
}

/** Czy da się pokazać miniaturę (obrazy, które przeglądarka umie wyświetlić). */
export const hasPreview = (meta: { type: string }) => /^image\/(png|jpe?g|gif|webp|avif|bmp)$/i.test(meta.type)
