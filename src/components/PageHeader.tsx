import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type PageHeaderIcon = 'home' | 'key' | 'calendar' | 'search' | 'shield' | 'bell' | 'pin' | 'sparkle'

type PageHeaderProps = {
  title: string
  subtitle: string
  icon?: PageHeaderIcon
  eyebrow?: string
  action?: ReactNode
  compact?: boolean
}

const iconNames: Record<PageHeaderIcon, IconName> = {
  home: 'home',
  key: 'key',
  calendar: 'calendar',
  search: 'search',
  shield: 'shield-check',
  bell: 'bell',
  pin: 'map-pin',
  sparkle: 'sparkles',
}

function PageHeader({
  title,
  subtitle,
  icon = 'sparkle',
  eyebrow = 'Mukoma Rent',
  action,
  compact = false,
}: PageHeaderProps) {
  return (
    <header className={compact
      ? 'flex items-start gap-3'
      : 'mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white/95 p-4 shadow-md shadow-green-950/5 sm:p-5'}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span aria-hidden="true" className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-green-600 to-teal-500 text-white shadow-md shadow-green-900/15 ${compact ? 'h-10 w-10 rounded-xl' : ''}`}>
          <Icon name={iconNames[icon]} size={20} />
        </span>
        <div className="min-w-0">
          {!compact && <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-green-700">{eyebrow}</p>}
          <h1 className={`bg-gradient-to-r from-green-950 via-green-800 to-teal-700 bg-clip-text font-bold tracking-tight text-transparent ${compact ? 'text-xl sm:text-2xl' : 'mt-0.5 text-3xl sm:text-4xl'}`}>
            {title}
          </h1>
          <p className={`text-sm leading-6 text-slate-600 ${compact ? 'mt-1' : 'mt-1'}`}>{subtitle}</p>
        </div>
      </div>
      {action && <div className="ml-14 sm:ml-auto">{action}</div>}
    </header>
  )
}

export default PageHeader
