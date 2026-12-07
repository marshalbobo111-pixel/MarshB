export type BackgroundVariant = 'public' | 'renter' | 'landlord' | 'admin'

const backgrounds: Record<BackgroundVariant, string> = {
  public: 'from-green-50 via-white to-teal-50',
  renter: 'from-green-50 via-white to-teal-50',
  landlord: 'from-green-50 via-white to-amber-50',
  admin: 'from-slate-50 via-green-50 to-slate-100',
}

const iconPattern = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='150' viewBox='0 0 180 150' fill='none' stroke='%23166534' stroke-opacity='.75' stroke-width='1.25' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m14 37 18-15 18 15M19 33v24h26V33M28 57V42h8v15'/%3E%3Ccircle cx='104' cy='38' r='8'/%3E%3Cpath d='m110 44 14 14m-5-5 5-5m-10 0 5-5'/%3E%3Cpath d='M151 99c0 11-13 22-13 22s-13-11-13-22a13 13 0 1 1 26 0Z'/%3E%3Ccircle cx='138' cy='99' r='4'/%3E%3C/svg%3E\")"

function PageBackground({ variant = 'public' }: { variant?: BackgroundVariant }) {
  const lowMemory = typeof navigator !== 'undefined'
    && 'deviceMemory' in navigator
    && typeof navigator.deviceMemory === 'number'
    && navigator.deviceMemory <= 4
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const showBlobs = !lowMemory && !reducedMotion

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br ${backgrounds[variant]}`}
    >
      <div
        className="absolute inset-0 opacity-[0.055]"
        style={{ backgroundImage: iconPattern, backgroundRepeat: 'repeat' }}
      />
      {showBlobs && (
        <>
          <div className="page-background-blob absolute -left-32 -top-32 hidden h-[27rem] w-[27rem] rounded-full bg-green-200/35 md:block" />
          <div className="page-background-blob absolute -bottom-40 -right-32 hidden h-[30rem] w-[30rem] rounded-full bg-teal-200/35 md:block" />
        </>
      )}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(255,255,255,.62) 0%, rgba(255,255,255,.30) 54%, rgba(255,255,255,0) 100%)',
        }}
      />
    </div>
  )
}

export default PageBackground
