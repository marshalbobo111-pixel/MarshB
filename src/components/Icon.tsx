export type IconName =
  | 'home' | 'key' | 'building' | 'map-pin' | 'bed' | 'bath' | 'ruler'
  | 'calendar' | 'calendar-plus' | 'clock' | 'bell' | 'heart' | 'user' | 'users'
  | 'shield-check' | 'badge-check' | 'star' | 'phone' | 'whatsapp' | 'message'
  | 'camera' | 'image' | 'upload' | 'trash' | 'pencil' | 'eye' | 'eye-off'
  | 'check' | 'check-circle' | 'x' | 'x-circle' | 'plus' | 'minus'
  | 'arrow-left' | 'arrow-right' | 'chevron-down' | 'chevron-up' | 'menu'
  | 'log-in' | 'log-out' | 'user-plus' | 'search' | 'filter' | 'sliders'
  | 'flag' | 'info' | 'alert-triangle' | 'dollar' | 'list' | 'layout-dashboard'
  | 'external-link' | 'sparkles' | 'lock' | 'file-text' | 'spinner' | 'mail'

const paths: Record<IconName, string> = {
  home: 'M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5M9 21v-7h6v7',
  key: 'M15 7a5 5 0 1 1-9.9 1M9 12l8 8m-3-3 3-3m-6 0 3-3',
  building: 'M4 21V3h16v18M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2M10 21v-4h4v4',
  'map-pin': 'M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  bed: 'M3 18v-6h18v6M5 12V7h6a4 4 0 0 1 4 4v1M3 18v3m18-3v3',
  bath: 'M4 13h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2Zm4-3V7a3 3 0 0 1 6 0',
  ruler: 'M4 18 18 4l2 2L6 20l-2-2ZM8 16l2-2m2 2 2-2m2 2 2-2',
  calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  'calendar-plus': 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m8 3v6m-3-3h6',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-15v5l3 2',
  bell: 'M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z',
  user: 'M20 21a8 8 0 0 0-16 0m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m8-11a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-3a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.7',
  'shield-check': 'M12 3 20 6v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Zm-3 9 2 2 4-4',
  'badge-check': 'm8 12 2.5 2.5L16 9M12 2l2.2 2.2 3.1-.4.8 3 2.7 1.5-1.5 2.7 1.5 2.7-2.7 1.5-.8 3-3.1-.4L12 22l-2.2-2.2-3.1.4-.8-3-2.7-1.5L4.7 13 3.2 10.3l2.7-1.5.8-3 3.1.4L12 2Z',
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3 5.18 2 2 0 0 1 5 3h3l2 5-2.5 1.5a16 16 0 0 0 7 7L16 14l6 2.92Z',
  whatsapp: 'M21 11.5a9 9 0 0 1-13.5 7.8L3 20l.7-4.3A9 9 0 1 1 21 11.5Zm-13 4 1.5.5a7 7 0 1 0-2-2l.5 1.5',
  message: 'M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8Z',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3V7Zm9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  image: 'M3 3h18v18H3V3Zm0 13 5-5 4 4 3-3 6 6M8 8h.01',
  upload: 'M12 16V4m-5 5 5-5 5 5M5 20h14',
  trash: 'M3 6h18M8 6V3h8v3m-9 0 1 15h8l1-15M10 10v7m4-7v7',
  pencil: 'M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4',
  eye: 'M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  'eye-off': 'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.7 10.7 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-3.1 3.9M6.2 6.2C3.9 7.7 2.5 12 2.5 12s3.5 7 9.5 7',
  check: 'm5 12 4 4L19 6',
  'check-circle': 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-5-3-6 6-3-3',
  x: 'M6 6l12 12M18 6 6 18',
  'x-circle': 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-7-5-6 10m6 0L9 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  'arrow-left': 'M19 12H5m6-6-6 6 6 6',
  'arrow-right': 'M5 12h14m-6-6 6 6-6 6',
  'chevron-down': 'm6 9 6 6 6-6',
  'chevron-up': 'm6 15 6-6 6 6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  'log-in': 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5m5 5H3',
  'log-out': 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9',
  'user-plus': 'M15 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m7-11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm10-3v6m-3-3h6',
  search: 'm21 21-4.5-4.5M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  filter: 'M3 5h18l-7 8v6l-4-2v-4L3 5Z',
  sliders: 'M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 10h6m2 2h6m2 4h6',
  flag: 'M5 22V4m0 1h11l-2 4 2 4H5',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6m0-10h.01',
  'alert-triangle': 'M12 3 2 21h20L12 3Zm0 6v5m0 4h.01',
  dollar: 'M12 1v22m5-18H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H7',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  'layout-dashboard': 'M3 3h7v7H3V3Zm11 0h7v11h-7V3ZM3 14h7v7H3v-7Zm11 4h7v3h-7v-3Z',
  'external-link': 'M14 3h7v7m0-7-9 9M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5',
  sparkles: 'm12 3 1.8 5.2L19 10l-5.2 1.8L12 16l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z',
  lock: 'M5 10h14v11H5V10Zm3 0V7a4 4 0 0 1 8 0v3',
  'file-text': 'M4 2h11l5 5v15H4V2Zm11 0v6h5M8 13h8m-8 4h8',
  spinner: 'M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83',
  mail: 'M3 5h18v14H3V5Zm0 1 9 7 9-7',
}

export function Icon({
  name,
  size = 20,
  className = '',
  filled = false,
}: {
  name: IconName
  size?: number
  className?: string
  filled?: boolean
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={paths[name]} />
    </svg>
  )
}
