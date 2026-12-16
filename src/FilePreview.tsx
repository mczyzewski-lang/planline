import { useEffect, useState } from 'react'
import { fileBlob, fileKind, fileSize, hasPreview, openFile } from './files'
import { t } from './i18n'
import { Close } from './icons'
import type { TaskFile } from './store'

type View = { kind: 'image' | 'pdf' | 'video' | 'audio'; url: string } | { kind: 'text'; text: string; cut: boolean } | { kind: 'none' }

const TEXT_LIMIT = 200_000
const isPdf = (f: TaskFile) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
const isText = (f: TaskFile) => /^text\/(plain|csv|markdown)$/i.test(f.type) || /\.(txt|md|csv|json|log)$/i.test(f.name)

/**
 * Podgląd załącznika przed pobraniem. Pokazujemy tylko rodzaje, które przeglądarka wyświetla bezpiecznie:
 * obrazy, PDF, wideo, dźwięk i zwykły tekst. Reszta (Word, Excel, archiwa) dostaje kartę z przyciskiem pobrania.
 */
export function FilePreview({ file, onClose, onError }: { file: TaskFile; onClose: () => void; onError: (msg: string) => void }) {
  const [view, setView] = useState<View | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  useEffect(() => {
    let gone = false
    let made: string | null = null
    const kind = hasPreview(file) ? 'image' : isPdf(file) ? 'pdf' : /^video\/(mp4|webm|quicktime)$/i.test(file.type) ? 'video' : /^audio\//i.test(file.type) ? 'audio' : isText(file) ? 'text' : 'none'
    if (kind === 'none') return setView({ kind: 'none' })
    fileBlob(file)
      .then(async (blob) => {
        if (gone) return
        if (kind === 'text') {
          const text = await blob.slice(0, TEXT_LIMIT).text()
          if (!gone) setView({ kind: 'text', text, cut: blob.size > TEXT_LIMIT })
          return
        }
        // typ ustawiamy sami, żeby plik nie został potraktowany jako strona
        made = URL.createObjectURL(kind === 'pdf' ? new Blob([blob], { type: 'application/pdf' }) : blob)
        setView({ kind, url: made })
      })
      .catch((e) => !gone && setFailed(e instanceof Error ? e.message : t('Nie udało się otworzyć pliku.')))
    return () => {
      gone = true
      if (made) URL.revokeObjectURL(made)
    }
  }, [file.id])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [onClose])

  const download = () => openFile(file).catch((e) => onError(e instanceof Error ? e.message : t('Nie udało się otworzyć pliku.')))
  const kind = fileKind(file)

  return (
    <div className="preview" role="dialog" aria-modal="true" aria-label={t('Podgląd pliku {name}', { name: file.name })} onClick={onClose}>
      <header className="preview-bar" onClick={(e) => e.stopPropagation()}>
        <span className="preview-name">
          <b>{file.name}</b>
          <small>{fileSize(file.size)}</small>
        </span>
        <button className="btn preview-download" onClick={download}>
          {t('Pobierz')}
        </button>
        <button className="iconbtn" onClick={onClose} aria-label={t('Zamknij')}>
          <Close />
        </button>
      </header>
      <div className="preview-body">
        {failed ? (
          <p className="preview-note" onClick={(e) => e.stopPropagation()}>
            {failed}
          </p>
        ) : !view ? (
          <img src="./logo-loader.gif" alt={t('Wczytuję…')} width={72} height={72} />
        ) : view.kind === 'image' ? (
          <img className="preview-img" src={view.url} alt={file.name} onClick={(e) => e.stopPropagation()} />
        ) : view.kind === 'pdf' ? (
          <iframe className="preview-frame" src={view.url} title={file.name} />
        ) : view.kind === 'video' ? (
          <video className="preview-img" src={view.url} controls playsInline onClick={(e) => e.stopPropagation()} />
        ) : view.kind === 'audio' ? (
          <audio src={view.url} controls onClick={(e) => e.stopPropagation()} />
        ) : view.kind === 'text' ? (
          <pre className="preview-text" onClick={(e) => e.stopPropagation()}>
            {view.text}
            {view.cut && `\n\n${t('Pokazany jest początek pliku. Pobierz go, żeby zobaczyć całość.')}`}
          </pre>
        ) : (
          <div className="preview-card" onClick={(e) => e.stopPropagation()}>
            <span className={`file-thumb file-icon file-icon--${kind.tone}`} aria-hidden="true">
              {kind.label}
            </span>
            <b>{file.name}</b>
            <p>{t('Tego rodzaju pliku przeglądarka nie pokaże. Pobierz go, żeby otworzyć w swoim programie.')}</p>
            <button className="btn" onClick={download}>
              {t('Pobierz')} · {fileSize(file.size)}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
