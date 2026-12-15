import { useRef, useState, type ReactNode } from 'react'
import { Play } from './icons'
import { t } from './i18n'

/**
 * Film „Jak to działa” z własnym, lekkim sterowaniem. Systemowe przyciski iOS
 * przyciemniają cały obraz na starcie, więc ich nie używamy: dotknięcie wstrzymuje
 * i wznawia, a pasek na dole pokazuje postęp i pozwala przewinąć.
 */
export function HowVideo({
  className = '',
  src = '/spaces-media/jak-to-dziala.mp4',
  poster = '/spaces-media/jak-to-dziala.jpg',
  autoPlay = true,
  label = t('Odtwórz'),
  after,
}: {
  className?: string
  src?: string
  poster?: string
  /** false: film czeka na dotknięcie (z dźwiękiem nie wolno startować samemu) */
  autoPlay?: boolean
  label?: string
  /** co pokazać na filmie po jego zakończeniu, np. wezwanie do działania */
  after?: (replay: () => void) => ReactNode
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(!autoPlay)
  const [ended, setEnded] = useState(false)
  const [part, setPart] = useState(0)
  const toggle = () => {
    const v = video.current
    if (!v) return
    if (v.ended) v.currentTime = 0
    if (v.paused) void v.play().catch(() => {})
    else v.pause()
  }
  return (
    <div className={`howvideo ${className}`}>
      <video
        ref={video}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        playsInline
        preload={autoPlay ? 'auto' : 'metadata'}
        onEnded={() => setEnded(true)}
        onClick={toggle}
        onPlay={() => {
          setPaused(false)
          setEnded(false)
        }}
        onPause={() => setPaused(true)}
        onTimeUpdate={(e) => setPart(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0)}
      />
      {ended && after ? (
        <div className="howvideo-after">{after(toggle)}</div>
      ) : paused && (
        <button className="howvideo-play" onClick={toggle} aria-label={label}>
          <Play width={30} height={30} />
        </button>
      )}
      <div
        className="howvideo-bar"
        role="slider"
        aria-label={t('Postęp filmu')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(part * 100)}
        onClick={(e) => {
          const v = video.current
          if (!v?.duration) return
          const r = e.currentTarget.getBoundingClientRect()
          v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration
        }}
      >
        <i style={{ width: `${part * 100}%` }} />
      </div>
    </div>
  )
}
