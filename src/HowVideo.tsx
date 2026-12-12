import { useRef, useState } from 'react'
import { Play } from './icons'

/**
 * Film „Jak to działa” z własnym, lekkim sterowaniem. Systemowe przyciski iOS
 * przyciemniają cały obraz na starcie, więc ich nie używamy: dotknięcie wstrzymuje
 * i wznawia, a pasek na dole pokazuje postęp i pozwala przewinąć.
 */
export function HowVideo({ className = '' }: { className?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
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
        src="/spaces-media/jak-to-dziala.mp4"
        poster="/spaces-media/jak-to-dziala.jpg"
        autoPlay
        playsInline
        preload="auto"
        onClick={toggle}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onTimeUpdate={(e) => setPart(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0)}
      />
      {paused && (
        <button className="howvideo-play" onClick={toggle} aria-label="Odtwórz">
          <Play width={30} height={30} />
        </button>
      )}
      <div
        className="howvideo-bar"
        role="slider"
        aria-label="Postęp filmu"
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
