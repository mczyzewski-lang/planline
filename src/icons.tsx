import type { ReactNode, SVGProps } from 'react'

const I = ({ children, ...p }: SVGProps<SVGSVGElement> & { children: ReactNode }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...p}
  >
    {children}
  </svg>
)
type P = SVGProps<SVGSVGElement>

export const Logo = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="11" cy="17" r="7" fill="#FFD23F" />
    <circle cx="31" cy="8" r="7" fill="#7FD6F2" />
    <circle cx="51" cy="17" r="7" fill="#5B7FE0" />
    <circle cx="31" cy="32" r="8" fill="#1B1D4D" />
    <path d="M9 44c4 9 12 14 22 14s18-5 22-14c-7 3-14 4.500-22 4.500S16 47 9 44z" fill="#1B1D4D" />
  </svg>
)

export const Star = ({ filled, ...p }: P & { filled?: boolean }) => (
  <I {...p} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 3.500l2.600 5.300 5.900.900-4.300 4.100 1 5.800L12 16.900l-5.200 2.700 1-5.800L3.500 9.700l5.900-.900z" />
  </I>
)
export const Check = (p: P) => (
  <I {...p} strokeWidth="2.6">
    <path d="M5 12.500l4.500 4.500L19 7.500" />
  </I>
)
export const ChevLeft = (p: P) => (
  <I {...p}>
    <path d="M15 5l-7 7 7 7" />
  </I>
)
export const ChevRight = (p: P) => (
  <I {...p}>
    <path d="M9 5l7 7-7 7" />
  </I>
)
export const Gear = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.400 15a1.700 1.700 0 0 0 .300 1.800l.100.100a2 2 0 1 1-2.800 2.800l-.100-.100a1.700 1.700 0 0 0-2.800 1.200V21a2 2 0 1 1-4 0v-.100a1.700 1.700 0 0 0-2.900-1.200l-.100.100a2 2 0 1 1-2.800-2.800l.100-.100A1.700 1.700 0 0 0 3.100 14H3a2 2 0 1 1 0-4h.100a1.700 1.700 0 0 0 1.200-2.900l-.100-.100a2 2 0 1 1 2.800-2.800l.100.100a1.700 1.700 0 0 0 2.900-1.200V3a2 2 0 1 1 4 0v.100a1.700 1.700 0 0 0 2.800 1.200l.100-.100a2 2 0 1 1 2.800 2.800l-.100.100a1.700 1.700 0 0 0 1.200 2.900H21a2 2 0 1 1 0 4h-.100a1.700 1.700 0 0 0-1.500 1z" />
  </I>
)
export const Video = (p: P) => (
  <I {...p}>
    <rect x="3" y="6.500" width="12.500" height="11" rx="2.500" />
    <path d="M15.500 10.500l5-3v9l-5-3z" />
  </I>
)
export const Pin = (p: P) => (
  <I {...p}>
    <path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z" />
    <circle cx="12" cy="9.500" r="2.500" />
  </I>
)
export const Close = (p: P) => (
  <I {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </I>
)
export const Trash = (p: P) => (
  <I {...p}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.500a1.500 1.500 0 0 0 1.500 1.500h7a1.500 1.500 0 0 0 1.500-1.500L18 7M9 7V4.500h6V7" />
  </I>
)
export const Plus = (p: P) => (
  <I {...p}>
    <path d="M12 5v14M5 12h14" />
  </I>
)
export const ArrowUp = (p: P) => (
  <I {...p} strokeWidth="2.200">
    <path d="M12 19V5M6 11l6-6 6 6" />
  </I>
)
export const Inbox = (p: P) => (
  <I {...p}>
    <path d="M3.500 13l2.700-7.500h11.600l2.700 7.500v5a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 18z" />
    <path d="M3.500 13H9a3 3 0 0 0 6 0h5.500" />
  </I>
)
export const Copy = (p: P) => (
  <I {...p}>
    <rect x="8.500" y="8.500" width="11" height="11" rx="2" />
    <path d="M15.500 8.500V6a1.500 1.500 0 0 0-1.500-1.500H6A1.500 1.500 0 0 0 4.500 6v8A1.500 1.500 0 0 0 6 15.500h2.500" />
  </I>
)
export const Rollover = (p: P) => (
  <I {...p}>
    <path d="M4 12a8 8 0 0 1 14-5.300M20 4v4h-4M20 12a8 8 0 0 1-14 5.300M4 20v-4h4" />
  </I>
)
export const External = (p: P) => (
  <I {...p}>
    <path d="M14 4.500h5.500V10M19.500 4.500L11 13M18 14v4a1.500 1.500 0 0 1-1.500 1.500h-10A1.500 1.500 0 0 1 5 18V8a1.500 1.500 0 0 1 1.500-1.500H10" />
  </I>
)
export const Clock = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="8.500" />
    <path d="M12 7.500V12l3 2" />
  </I>
)
export const Calendar = (p: P) => (
  <I {...p}>
    <rect x="4" y="5.500" width="16" height="14.500" rx="2.500" />
    <path d="M4 10h16M8.500 3.500v4M15.500 3.500v4" />
  </I>
)

/** Znak Google Meet — używany wyłącznie przy linkach meet.google.com. */
export const MeetLogo = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={(size * 72) / 87.5} viewBox="0 0 87.5 72" aria-hidden="true">
    <path fill="#00832d" d="M49.5 36l8.53 9.75 11.47 7.33 2-17.02-2-16.64-11.69 6.44z" />
    <path fill="#0066da" d="M0 51.5V66c0 3.315 2.685 6 6 6h14.5l3-10.960-3-9.540-9.950-3z" />
    <path fill="#e94235" d="M20.5 0L0 20.5l10.550 3 9.950-3 2.950-9.410z" />
    <path fill="#2684fc" d="M20.5 20.5H0v31h20.5z" />
    <path
      fill="#00ac47"
      d="M82.6 8.680L69.5 19.420v33.660l13.160 10.790c1.970 1.540 4.850.135 4.850-2.370V11c0-2.535-2.945-3.925-4.910-2.320zM49.5 36v15.5h-29V72h43c3.315 0 6-2.685 6-6V53.080z"
    />
    <path fill="#ffba00" d="M63.5 0h-43v20.5h29V36l20-16.570V6c0-3.315-2.685-6-6-6z" />
  </svg>
)
export const Timer = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 9.5v4l2.500 1.500M9.500 3h5M12 3v3" />
  </I>
)
export const Play = (p: P) => (
  <I {...p} fill="currentColor" stroke="none">
    <path d="M8 5.200v13.600a1 1 0 0 0 1.500.900l11-6.800a1 1 0 0 0 0-1.800l-11-6.800A1 1 0 0 0 8 5.200z" />
  </I>
)
export const Pause = (p: P) => (
  <I {...p} fill="currentColor" stroke="none">
    <rect x="6" y="5" width="4.500" height="14" rx="1.200" />
    <rect x="13.500" y="5" width="4.500" height="14" rx="1.200" />
  </I>
)
export const Reset = (p: P) => (
  <I {...p}>
    <path d="M4.500 12a7.500 7.500 0 1 0 2.300-5.400M4.500 4.500v4h4" />
  </I>
)
export const ChevDown = (p: P) => (
  <I {...p}>
    <path d="M5 9l7 7 7-7" />
  </I>
)
export const Music = (p: P) => (
  <I {...p}>
    <path d="M9 18V6l10-2v12" />
    <circle cx="6.500" cy="18" r="2.500" />
    <circle cx="16.500" cy="16" r="2.500" />
  </I>
)
