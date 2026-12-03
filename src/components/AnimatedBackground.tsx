function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100"
    >
      <div className="animated-blob blob-green absolute -left-24 -top-24 h-[20rem] w-[20rem] rounded-full bg-gradient-to-br from-green-300/60 to-emerald-400/30 blur-3xl md:-left-32 md:-top-32 md:h-[28rem] md:w-[28rem]" />
      <div className="animated-blob blob-teal absolute -bottom-36 -right-24 h-[24rem] w-[24rem] rounded-full bg-gradient-to-br from-teal-300/50 to-cyan-400/30 blur-3xl md:-bottom-48 md:-right-32 md:h-[34rem] md:w-[34rem]" />
      <div className="animated-blob blob-emerald absolute left-[38%] top-[35%] h-[18rem] w-[18rem] rounded-full bg-gradient-to-br from-emerald-300/35 to-green-400/25 blur-3xl md:h-[24rem] md:w-[24rem]" />

      <svg className="float-icon float-house absolute left-[8%] top-[28%] h-10 w-10 text-green-800/15 sm:h-14 sm:w-14" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 22 18-15 18 15M11 19v22h26V19M20 41V27h8v14" />
      </svg>
      <svg className="float-icon float-key absolute right-[10%] top-[54%] h-9 w-9 text-emerald-900/15 sm:h-12 sm:w-12" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="17" cy="18" r="9" />
        <path d="m23.5 24.5 16 16m-6-6 5-5m-10 0 5-5" />
      </svg>
      <svg className="float-icon float-pin absolute bottom-[12%] left-[57%] h-8 w-8 text-teal-900/15 sm:h-12 sm:w-12" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M38 20c0 11-14 23-14 23S10 31 10 20a14 14 0 1 1 28 0Z" />
        <circle cx="24" cy="20" r="5" />
      </svg>
    </div>
  )
}

export default AnimatedBackground
