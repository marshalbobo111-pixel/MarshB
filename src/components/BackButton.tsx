import { useNavigate } from 'react-router-dom'
import { Icon } from './Icon'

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
      navigate(fallbackTo, { replace: true })
    }
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:text-green-900"
    >
      <Icon name="arrow-left" size={18} />
      Back
    </button>
  )
}

export default BackButton
