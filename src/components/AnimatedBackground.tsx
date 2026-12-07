function AnimatedBackground() {
  const memory = typeof navigator === 'undefined'
    ? undefined
    : (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const lowPower = memory !== undefined && memory <= 4
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100"
    >
      <div className={`animated-blob blob-green absolute -left-24 -top-24 h-[18rem] w-[18rem] rounded-full bg-gradient-to-br from-green-300/35 to-emerald-400/20 ${lowPower || reducedMotion ? '' : 'blur-3xl'} md:-left-32 md:-top-32 md:h-[25rem] md:w-[25rem]`} />
      <div className={`animated-blob blob-teal absolute -bottom-32 -right-20 h-[19rem] w-[19rem] rounded-full bg-gradient-to-br from-teal-300/35 to-cyan-400/20 ${lowPower || reducedMotion ? '' : 'blur-3xl'} md:-bottom-48 md:-right-32 md:h-[29rem] md:w-[29rem]`} />
      {!lowPower && !reducedMotion && (
        <div className="animated-blob blob-emerald absolute left-[38%] top-[35%] hidden h-[20rem] w-[20rem] rounded-full bg-gradient-to-br from-emerald-300/25 to-green-400/20 blur-3xl md:block md:h-[24rem] md:w-[24rem]" />
      )}

      <svg className="float-icon float-house absolute left-[3%] top-[28%] hidden h-10 w-10 text-green-800/10 md:block md:h-14 md:w-14" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 22 18-15 18 15M11 19v22h26V19M20 41V27h8v14" />
      </svg>
      <svg className="float-icon float-key absolute right-[3%] top-[54%] hidden h-9 w-9 text-emerald-900/10 md:block md:h-12 md:w-12" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="17" cy="18" r="9" />
        <path d="m23.5 24.5 16 16m-6-6 5-5m-10 0 5-5" />
      </svg>
      <svg className="float-icon float-pin absolute bottom-[8%] left-[4%] hidden h-8 w-8 text-teal-900/10 md:block md:h-12 md:w-12" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M38 20c0 11-14 23-14 23S10 31 10 20a14 14 0 1 1 28 0Z" />
        <circle cx="24" cy="20" r="5" />
      </svg>
    </div>
  )
}

export default AnimatedBackground
