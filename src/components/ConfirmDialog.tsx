import { useId, useRef } from 'react'
import useFocusTrap from '../hooks/useFocusTrap'
import { Icon } from './Icon'

type ConfirmDialogProps = {
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  busy?: boolean
  onCancel: () => void
  onConfirm: () => void
  destructive?: boolean
}

function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  busy = false,
  onCancel,
  onConfirm,
  destructive = false,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  useFocusTrap(dialogRef, true, () => {
    if (!busy) onCancel()
  })

  return (
    <div className="confirm-backdrop-enter fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onCancel()
    }}>
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="confirm-panel-enter w-full max-w-md rounded-2xl border border-green-100 bg-white p-5 shadow-2xl sm:p-6"
      >
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${destructive ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
          <Icon name={destructive ? 'alert-triangle' : 'info'} size={21} />
        </span>
        <h2 id={titleId} className="mt-4 text-xl font-bold tracking-tight text-green-950">{title}</h2>
        <p id={descriptionId} className="mt-2 leading-relaxed text-slate-700">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" disabled={busy} onClick={onCancel} className="min-h-11 rounded-xl border border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            {cancelLabel}
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className={`min-h-11 rounded-xl px-4 font-semibold text-white disabled:opacity-60 ${destructive ? 'bg-red-700 hover:bg-red-800' : 'bg-green-700 hover:bg-green-800'}`}>
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

export default ConfirmDialog
