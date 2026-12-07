import { Link } from 'react-router-dom'

type EmptyStateProps = {
  title: string
  description: string
  actionLabel?: string
  to?: string
  onAction?: () => void
  icon?: 'home' | 'key' | 'calendar'
}

function EmptyState({
  title,
  description,
  actionLabel,
  to,
  onAction,
  icon = 'home',
}: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-green-100 bg-white p-7 text-center shadow-sm sm:p-9">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-green-100 to-teal-100 text-green-800">
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8" aria-hidden="true">
          {icon === 'home' && <path d="m6 22 18-16 18 16M11 19v23h26V19M20 42V27h8v15" />}
          {icon === 'key' && <><circle cx="17" cy="18" r="9" /><path d="m23 24 16 16m-6-6 5-5m-10 0 5-5" /></>}
          {icon === 'calendar' && <><rect x="7" y="10" width="34" height="31" rx="3" /><path d="M15 6v8m18-8v8M7 19h34m-25 9h5m5 0h5m-15 7h5" /></>}
        </svg>
      </span>
      <h2 className="mt-4 text-lg font-semibold text-green-950">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{description}</p>
      {actionLabel && to && (
        <Link to={to} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-green-600 px-4 text-sm font-semibold text-white">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="mt-5 min-h-11 rounded-xl bg-green-600 px-4 text-sm font-semibold text-white">
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export default EmptyState
