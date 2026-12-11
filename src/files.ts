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

async function upload(id: string): Promise<boolean> {
  const token = session()
  const meta = metaOf(id)
  if (!meta) return true // plik zdjęto z zadania, zanim poszedł na serwer
  if (!token) return false
  const blob = await store<Blob | undefined>('readonly', (s) => s.get(id))
  if (!blob) return true
  const res = await fetch(`/api/files/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${token}`, 'X-File-Name': encodeURIComponent(meta.name), 'X-File-Type': meta.type },
    body: blob,
  })
  // 4xx (np. brak miejsca) nie naprawi się samo — nie ponawiamy w kółko
  return res.ok || (res.status >= 400 && res.status < 500 && res.status !== 401)
}

let flushing = false
/** Wysyła na serwer pliki, które czekają (dodane bez sieci albo przed zalogowaniem). */
export async function flushUploads() {
  if (flushing || !session()) return
  flushing = true
  try {
    for (const id of pending()) {
      const done = await upload(id).catch(() => false)
      if (done) setPending(pending().filter((p) => p !== id))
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
      problem = `Do zadania można dodać najwyżej ${MAX_FILES} plików.`
      break
    }
    if (file.size > MAX_FILE) {
      problem = `„${file.name}” ma ponad 10 MB — tak dużego pliku nie da się dodać.`
      continue
    }
    const meta: TaskFile = { id: crypto.randomUUID(), name: file.name.slice(0, 200), size: file.size, type: file.type || 'application/octet-stream' }
    try {
      await store('readwrite', (s) => s.put(file, meta.id))
    } catch {
      problem = 'Przeglądarka nie pozwoliła zapisać pliku (brak miejsca albo tryb prywatny).'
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
  await store('readwrite', (s) => s.delete(id)).catch(() => {})
  if (session()) await api('DELETE', `/files/${id}`).catch(() => {})
}

/** Treść pliku: z pamięci przeglądarki, a gdy jej tu nie ma — z serwera (plik dodany na innym urządzeniu). */
export async function fileBlob(meta: TaskFile): Promise<Blob> {
  const local = await store<Blob | undefined>('readonly', (s) => s.get(meta.id)).catch(() => undefined)
  if (local) return local
  const token = session()
  if (!token) throw new Error('Tego pliku nie ma na tym urządzeniu. Zaloguj się, żeby go pobrać.')
  const res = await fetch(`/api/files/${meta.id}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(res.status === 404 ? 'Plik nie został jeszcze wysłany z urządzenia, na którym go dodano.' : 'Nie udało się pobrać pliku.')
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

export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`)
