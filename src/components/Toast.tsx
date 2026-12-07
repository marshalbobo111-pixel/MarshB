import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

type ToastProps = {
  message: string
  type: 'success' | 'error'
  onDismiss: () => void
}

function Toast({ message, type, onDismiss }: ToastProps) {
  const [leaving, setLeaving] = useState(false)
  const dismissRef = useRef(onDismiss)

  useEffect(() => {
    dismissRef.current = onDismiss
  }, [onDismiss])

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setLeaving(true), 4_000)
    const dismissTimer = window.setTimeout(() => dismissRef.current(), 4_300)
    return () => {
      window.clearTimeout(leaveTimer)
      window.clearTimeout(dismissTimer)
    }
  }, [message])

  const success = type === 'success'
  return (
    <div
      role={success ? 'status' : 'alert'}
      aria-live={success ? 'polite' : 'assertive'}
      className={`fixed right-4 top-20 z-50 flex max-w-sm items-start gap-3 rounded-2xl border bg-white p-4 shadow-xl ${
        success ? 'border-green-200 text-green-950' : 'border-red-200 text-red-950'
      } ${leaving ? 'toast-leave' : 'toast-enter'}`}
    >
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
        <Icon name={success ? 'check-circle' : 'alert-triangle'} size={19} className={success ? 'fade-up' : ''} />
      </span>
      <p className="flex-1 text-sm font-medium leading-relaxed">{message}</p>
      <button type="button" aria-label="Dismiss notification" onClick={onDismiss} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100">
        <Icon name="x" size={17} />
      </button>
    </div>
  )
}

export default Toast
