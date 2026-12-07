import { useEffect, useState } from 'react'
import { Icon, type IconName } from './Icon'

type StatCardProps = {
  label: string
  value: number
  icon: IconName
  onClick: () => void
  active?: boolean
}

function StatCard({ label, value, icon, onClick, active = false }: StatCardProps) {
  const [shownValue, setShownValue] = useState(0)

  useEffect(() => {
    let frame = 0
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame = requestAnimationFrame(() => setShownValue(value))
      return () => cancelAnimationFrame(frame)
    }

    let startTime = 0
    const duration = 500
    function tick(time: number) {
      if (!startTime) startTime = time
      const progress = Math.min((time - startTime) / duration, 1)
      setShownValue(Math.round(value * progress))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-28 rounded-2xl border bg-white/95 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        active ? 'border-green-500 ring-2 ring-green-100' : 'border-green-100'
      }`}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-slate-600">{label}</span>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-green-50 text-green-700"><Icon name={icon} size={18} /></span>
      </span>
      <span className="mt-2 block text-3xl font-bold tracking-tight text-green-950">{shownValue}</span>
    </button>
  )
}

export default StatCard
