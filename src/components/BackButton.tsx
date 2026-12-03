import { useNavigate } from 'react-router-dom'

type BackButtonProps = {
  fallbackTo: string
}

function hasHistoryIndex(value: unknown): value is { idx: number } {
  return typeof value === 'object' &&
    value !== null &&
    'idx' in value &&
    typeof value.idx === 'number'
}

function BackButton({ fallbackTo }: BackButtonProps) {
  const navigate = useNavigate()

  function goBack() {
    const historyState: unknown = window.history.state
    if (hasHistoryIndex(historyState) && historyState.idx > 0) {
      navigate(-1)
    } else {
      navigate(fallbackTo)
    }
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:text-green-900"
    >
      <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4 fill-none stroke-current stroke-2">
        <path d="M12.5 4 6.5 10l6 6M7 10h10" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Back
    </button>
  )
}

export default BackButton
