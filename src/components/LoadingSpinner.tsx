type LoadingSpinnerProps = {
  label: string
  className?: string
}

function LoadingSpinner({ label, className = '' }: LoadingSpinnerProps) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 text-sm text-green-800 ${className}`}>
      <span aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-green-200 border-t-green-700" />
      <span>{label}</span>
    </span>
  )
}

export default LoadingSpinner
