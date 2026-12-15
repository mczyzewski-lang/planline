import { t } from './i18n'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { fileBlob, fileKind, fileSize, getUploads, hasPreview, subscribeUploads } from './files'
import { Close } from './icons'
import type { TaskFile } from './store'

/** Miniatura obrazu albo ikona z rodzajem pliku. */
function FileThumb({ file }: { file: TaskFile }) {
  const [url, setUrl] = useState<string | null>(null)
  const preview = hasPreview(file)
  useEffect(() => {
    if (!preview) return
    let gone = false
    let made: string | null = null
    fileBlob(file)
      .then((blob) => {
        if (gone) return
        made = URL.createObjectURL(blob)
        setUrl(made)
      })
      .catch(() => {})
    return () => {
      gone = true
      if (made) URL.revokeObjectURL(made)
    }
  }, [file.id, preview])
  const kind = fileKind(file)
  if (url) return <img className="file-thumb" src={url} alt="" onError={() => setUrl(null)} />
  return (
    <span className={`file-thumb file-icon file-icon--${kind.tone}`} aria-hidden="true">
      {kind.label}
    </span>
  )
}

export function FileRow({ file, onOpen, onRemove }: { file: TaskFile; onOpen: () => void; onRemove: () => void }) {
  const state = useSyncExternalStore(subscribeUploads, getUploads)[file.id]
  const percent = state?.status === 'sending' ? Math.round(state.progress * 100) : null
  return (
    <li className={state?.status === 'failed' ? 'is-failed' : undefined}>
      <button className="files-open" onClick={onOpen} title={t('Otwórz plik')}>
        <FileThumb file={file} />
        <span className="file-text">
          <span className="file-name">{file.name}</span>
          {percent !== null ? (
            <>
              <span className="file-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t('Wysyłanie pliku {name}', { name: file.name })}>
                <i style={{ width: `${percent}%` }} />
              </span>
              <small>{t('Wysyłanie {percent}%', { percent })}</small>
            </>
          ) : state?.status === 'queued' ? (
            <small>{t('Czeka na wysłanie')}</small>
          ) : state?.status === 'failed' ? (
            <small className="file-error">{state.reason}</small>
          ) : (
            <small>{fileSize(file.size)}</small>
          )}
        </span>
      </button>
      <button className="iconbtn" onClick={onRemove} aria-label={t('Usuń plik {name}', { name: file.name })}>
        <Close width={16} height={16} />
      </button>
    </li>
  )
}
