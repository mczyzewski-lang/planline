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
  <svg width={(size * 256) / 299} height={size} viewBox="0 0 256 299" fill="none" aria-hidden="true">
    <path d="M163.809 162.34C163.809 182.148 147.752 198.205 127.945 198.205C108.137 198.205 92.0801 182.148 92.0801 162.34C92.0801 142.533 108.137 126.476 127.945 126.476C147.752 126.476 163.809 142.533 163.809 162.34Z" fill="#191D45"/>
    <path d="M159.473 31.7584C159.473 49.2984 145.254 63.5171 127.714 63.5171C110.174 63.5171 95.9556 49.2984 95.9556 31.7584C95.9556 14.2184 110.174 -0.000231177 127.714 -0.000231177C145.254 -0.000231177 159.473 14.2184 159.473 31.7584Z" fill="#76D3F6"/>
    <path d="M255.889 82.0198C255.889 99.5598 241.671 113.78 224.131 113.78C206.591 113.78 192.372 99.5598 192.372 82.0198C192.372 64.4798 206.591 50.2611 224.131 50.2611C241.671 50.2611 255.889 64.4798 255.889 82.0198Z" fill="#3E56AF"/>
    <path d="M0 82.0198C0 99.5598 14.2193 113.78 31.7588 113.78C49.2989 113.78 63.5183 99.5598 63.5183 82.0198C63.5183 64.4798 49.2989 50.2611 31.7588 50.2611C14.2193 50.2611 0 64.4798 0 82.0198Z" fill="#F9D905"/>
    <path d="M127.987 298.187C99.9687 298.187 71.9567 291.305 46.4145 277.543C33.2661 270.457 28.351 254.055 35.4359 240.906C42.5197 227.756 58.9245 222.841 72.0713 229.928C107.066 248.785 148.843 248.796 183.825 229.96C196.975 222.879 213.377 227.8 220.459 240.951C227.539 254.101 222.619 270.503 209.468 277.584C183.96 291.317 155.971 298.187 127.987 298.187Z" fill="#191D45"/>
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
/** Przestrzenie: trzy kropki nad łukiem, jak w logo - ludzie wokół jednego planu */
export const Spaces = (p: P) => (
  <I {...p}>
    <circle className="spaces-dot spaces-dot--1" cx="4.800" cy="9.500" r="2.200" />
    <circle className="spaces-dot spaces-dot--2" cx="12" cy="5" r="2.200" />
    <circle className="spaces-dot spaces-dot--3" cx="19.200" cy="9.500" r="2.200" />
    <path d="M5.500 16.500c4 3.600 9 3.600 13 0" />
  </I>
)
export const Mic = (p: P) => (
  <I {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11.500a6.500 6.500 0 0 0 13 0" />
    <path d="M12 18v3" />
  </I>
)
export const Clip = (p: P) => (
  <I {...p}>
    <path d="M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8" />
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
export const Chat = (p: P) => (
  <I {...p}>
    <path d="M20 11.500a7.500 7.500 0 0 1-11 6.600L4.500 19.500l1.300-4.200A7.500 7.500 0 1 1 20 11.500z" />
  </I>
)
export const Hash = (p: P) => (
  <I {...p}>
    <path d="M9.500 4.500l-2 15M16.500 4.500l-2 15M5 9.500h15M4 14.500h15" />
  </I>
)
export const Copy = (p: P) => (
  <I {...p}>
    <rect x="8.500" y="8.500" width="11" height="11" rx="2" />
    <path d="M15.500 8.500V6a1.500 1.500 0 0 0-1.500-1.500H6A1.500 1.500 0 0 0 4.500 6v8A1.500 1.500 0 0 0 6 15.500h2.500" />
  </I>
)
export const Share = (p: P) => (
  <I {...p}>
    <path d="M12 15V4M8 7.500 12 3.500l4 4M6.500 11H6a1.500 1.500 0 0 0-1.500 1.500v6A1.500 1.500 0 0 0 6 20h12a1.500 1.500 0 0 0 1.500-1.500v-6A1.500 1.500 0 0 0 18 11h-.500" />
  </I>
)
export const Pencil = (p: P) => (
  <I {...p}>
    <path d="M4.500 19.500l1-4L16 5a2.100 2.100 0 0 1 3 3L8.500 18.500l-4 1ZM14 7l3 3" />
  </I>
)
export const Rollover = (p: P) => (
  <I {...p}>
    <path d="M4 12a8 8 0 0 1 14-5.300M20 4v4h-4M20 12a8 8 0 0 1-14 5.300M4 20v-4h4" />
  </I>
)
export const Repeat = (p: P) => (
  <I {...p}>
    <path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4" />
  </I>
)
export const More = (p: P) => (
  <I {...p}>
    <circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none" />
  </I>
)
export const External = (p: P) => (
  <I {...p}>
    <path d="M14 4.500h5.500V10M19.500 4.500L11 13M18 14v4a1.500 1.500 0 0 1-1.500 1.500h-10A1.500 1.500 0 0 1 5 18V8a1.500 1.500 0 0 1 1.500-1.500H10" />
  </I>
)
export const Flame = (p: P) => (
  <I {...p}>
    <path d="M12 3c.600 3.200 4.500 5.200 4.500 9.800a4.500 4.500 0 0 1-9 0c0-1.500.600-2.700 1.500-3.600.300 1.300 1 2 2 2.300C10.500 8.500 10.800 5.500 12 3z" />
  </I>
)
export const Bell = (p: P) => (
  <I {...p}>
    <path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15z" />
    <path d="M10 20.500a2.200 2.200 0 0 0 4 0" />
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

/** Znak Google Meet - używany wyłącznie przy linkach meet.google.com. */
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
export const Stop = (p: P) => (
  <I {...p}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none" />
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
export const Users = (p: P) => (
  <I {...p}>
    <circle cx="9" cy="8.5" r="3.2" />
    <path d="M3 19c.6-3.200 3-5 6-5s5.400 1.800 6 5M16 5.600a3.200 3.200 0 0 1 0 5.800M17.500 14.300c2 .700 3.200 2.300 3.500 4.700" />
  </I>
)
export const ListCheck = (p: P) => (
  <I {...p}>
    <path d="M4 7l1.800 1.800L9 5.500M4 16l1.800 1.800L9 14.500M12.500 7.500H20M12.500 16.500H20" />
  </I>
)
export const Smile = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.5 14c.9 1.2 2.100 1.800 3.500 1.800s2.600-.600 3.500-1.800M9 10h.010M15 10h.010" />
  </I>
)
