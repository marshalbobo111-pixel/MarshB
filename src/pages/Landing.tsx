import { useEffect, useRef, useState } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { db } from '../firebase'
import { normalizeLocation, supportedLocations } from '../lib/locations'

const heroPhotos = [
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1600210491369-e753d80a41f3?auto=format&fit=crop&w=1600&q=80',
]

const valueCards: { title: string; description: string; icon: IconName }[] = [
  {
    title: 'Landlords you can trust',
    description: 'Landlords can be verified by our team, and verified ones carry a badge.',
    icon: 'shield-check',
  },
  {
    title: 'Viewings in a few taps',
    description: 'Pick a time that suits you and send a request. No endless back and forth.',
    icon: 'calendar',
  },
  {
    title: 'Honest reviews',
    description: 'Renters who have viewed a place can leave a review, so you hear from real people.',
    icon: 'star',
  },
  {
    title: 'Made for Zimbabwe',
    description: 'Listings across Harare, Bulawayo, Mutare and beyond, with WhatsApp contact built in.',
    icon: 'map-pin',
  },
]

const howItWorks: { title: string; description: string; icon: IconName }[] = [
  { title: 'Find a place', description: 'Browse photos and details to find a home that suits you.', icon: 'search' },
  { title: 'Book a viewing time', description: 'Choose an available time and send the landlord a request.', icon: 'calendar-plus' },
  { title: 'Meet the landlord and decide', description: 'Visit in person, ask your questions and decide what feels right.', icon: 'key' },
]

const landlordBenefits: { title: string; description: string; icon: IconName }[] = [
  { title: 'List your place', description: 'Share clear photos and the address with people looking for a home.', icon: 'camera' },
  { title: 'Choose viewing times', description: 'Set times that fit around your day.', icon: 'clock' },
  { title: 'Keep requests together', description: 'See viewing requests and messages in one place.', icon: 'message' },
]

const safetyTips: { text: string; icon: IconName }[] = [
  { text: 'View the place in person before paying.', icon: 'eye' },
  { text: 'Never pay a deposit before seeing the place.', icon: 'lock' },
  { text: 'Bring someone you trust with you.', icon: 'users' },
  { text: 'Ask for a written agreement.', icon: 'file-text' },
  { text: 'Report anything suspicious using the report button.', icon: 'flag' },
]

const locations: [string, string][] = supportedLocations.map(({ city, suburbs }) => [city, suburbs[0] ?? ''])

const questions = [
  ['Is it free?', 'Browsing listings is free. Any rent, fees or deposit should be discussed with the landlord and agreed in writing.'],
  ['How do viewings work?', 'Choose an available time on a listing and send a request. The landlord can confirm or decline it.'],
  ['How do I become a verified landlord?', 'A Mukoma Rent admin can verify a landlord account after reviewing its details.'],
  ['What if a landlord does not show up?', 'Keep a record of the agreed time. You can contact the landlord or report the listing if you have a concern.'],
  ['How do I report a listing?', 'Open the listing and use the report button to tell us what concerns you.'],
  ['Which areas are covered?', 'Listings can come from across Zimbabwe. Browse the available places or use the filters to search an area.'],
]

function Landing() {
  const [activePhoto, setActivePhoto] = useState(0)
  const [activeCityCounts, setActiveCityCounts] = useState<Record<string, number> | null>(null)
  const valueCardsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setActivePhoto((current) => (current + 1) % heroPhotos.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true
    void getDocs(query(collection(db, 'listings'), where('status', '==', 'active')))
      .then((snapshot) => {
        const counts: Record<string, number> = {}
        snapshot.docs.forEach((listing) => {
          const city = listing.data().city
          if (typeof city !== 'string') return
          const key = normalizeLocation(city)
          counts[key] = (counts[key] ?? 0) + 1
        })
        if (active) setActiveCityCounts(counts)
      })
      .catch((error: unknown) => console.error('Unable to load city listing counts.', error))
    return () => { active = false }
  }, [])

  useEffect(() => {
    const root = valueCardsRef.current
    const cards = root?.querySelectorAll<HTMLElement>('[data-value-card]')
    if (!root || !cards?.length) return

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      cards.forEach((card) => card.classList.add('is-visible'))
      return
    }

    root.classList.add('reveal-ready')
    const reveal = (card: HTMLElement) => {
      card.classList.remove('reveal-pending')
      card.classList.add('is-visible')
    }
    cards.forEach((card) => card.classList.add('reveal-pending'))

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) return
        reveal(entry.target)
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' })

    cards.forEach((card) => observer.observe(card))
    const fallbackTimer = window.setTimeout(() => {
      cards.forEach(reveal)
      observer.disconnect()
    }, 1500)

    return () => {
      window.clearTimeout(fallbackTimer)
      observer.disconnect()
      root.classList.remove('reveal-ready')
    }
  }, [])

  return (
    <main className="relative z-10">
      <section className="relative isolate min-h-[600px] overflow-hidden bg-green-950">
        <div className="absolute inset-0 -z-10" aria-hidden="true">
          {heroPhotos.map((src, index) => (
            <img
              key={src}
              src={src}
              alt=""
              fetchPriority={index === 0 ? 'high' : 'auto'}
              loading={index === 0 ? 'eager' : 'lazy'}
              decoding="async"
              className={`hero-photo absolute inset-0 h-full w-full object-cover ${activePhoto === index ? 'opacity-100' : 'opacity-0'}`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-green-950/90 via-green-900/75 to-green-900/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-green-950/50 via-transparent to-green-950/10" />
        </div>
        <div className="mx-auto grid min-h-[600px] max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <p className="fade-up inline-flex rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white">
              Rentals across Zimbabwe
            </p>
            <h1 className="fade-up fade-up-delay-1 mt-6 text-5xl font-bold leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Find a home you&apos;ll{' '}
              <span className="bg-gradient-to-r from-lime-200 via-emerald-200 to-teal-100 bg-clip-text text-transparent">love</span>, without the runaround.
            </h1>
            <p className="fade-up fade-up-delay-2 mt-6 max-w-xl text-base leading-relaxed text-white sm:text-lg">
              Browse real photos, book a viewing time that suits you, and meet the landlord in person. Simple, safe and honest.
            </p>
            <div className="fade-up fade-up-delay-2 mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/login?role=renter" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3.5 text-center font-semibold text-white shadow-lg shadow-green-950/20 transition hover:bg-green-700">
                <Icon name="key" size={18} />I&apos;m looking for a place
              </Link>
              <Link to="/login?role=landlord" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/50 bg-white/10 px-5 py-3.5 text-center font-semibold text-white transition hover:bg-white/20">
                <Icon name="home" size={18} />I have a place to let
              </Link>
            </div>
            <p className="mt-5 text-sm text-white">
              New to Mukoma Rent? <Link to="/signup" className="font-semibold text-white underline underline-offset-4">Create an account</Link>
            </p>
          </div>
          <aside className="hidden rounded-3xl border border-white/25 bg-green-950/55 p-7 text-white shadow-xl lg:block">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-emerald-100">A place to begin</p>
            <p className="mt-4 text-3xl font-bold leading-tight tracking-tight">Browse homes. Visit in person. Decide with confidence.</p>
            <div className="mt-7 flex items-center gap-3 border-t border-white/25 pt-5">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-400/20 text-white"><Icon name="home" size={22} /></span>
              <p className="text-sm leading-relaxed text-white">Explore available homes and connect directly with landlords.</p>
            </div>
          </aside>
        </div>
      </section>

      <section id="stay-safe" className="w-full py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div ref={valueCardsRef} className="rounded-3xl border border-green-100 bg-white/95 p-5 shadow-sm sm:p-8">
            <h2 className="text-3xl font-bold tracking-tight text-green-950 sm:text-4xl">What we&apos;re known for</h2>
            <p className="mt-3 text-base leading-relaxed text-slate-700">The things renters and landlords tell us matter most.</p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {valueCards.map((card, index) => (
                <article
                  key={card.title}
                  data-value-card
                  style={{ transitionDelay: `${index * 80}ms` }}
                  className="value-card rounded-2xl border border-green-100 bg-white p-5 shadow-sm"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-green-50 text-green-700">
                    <Icon name={card.icon} size={20} />
                  </span>
                  <h3 className="mt-4 text-lg font-bold tracking-tight text-green-950">{card.title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-slate-700">{card.description}</p>
                </article>
              ))}
            </div>
            <Link to="/browse" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-green-700 px-5 font-semibold text-white">
              <Icon name="search" size={18} />Browse homes
            </Link>
          </div>
        </div>
      </section>

      <section className="w-full py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-green-100 bg-white/95 p-5 shadow-sm sm:p-8">
          <h2 className="text-3xl font-bold tracking-tight text-green-950 sm:text-4xl">How it works</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {howItWorks.map((step) => (
              <li key={step.title} className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-green-50 text-green-700"><Icon name={step.icon} size={20} /></span>
                <h3 className="mt-4 text-xl font-bold tracking-tight text-green-950">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-slate-700">{step.description}</p>
              </li>
            ))}
          </ol>
          </div>
        </div>
      </section>

      <section className="w-full py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-green-100 bg-white/95 p-5 shadow-sm sm:p-8">
          <h2 className="text-3xl font-bold tracking-tight text-green-950 sm:text-4xl">For landlords</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {landlordBenefits.map((benefit) => (
              <article key={benefit.title} className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-green-50 text-green-700"><Icon name={benefit.icon} size={20} /></span>
                <h3 className="mt-4 text-xl font-bold tracking-tight text-green-950">{benefit.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-slate-700">{benefit.description}</p>
              </article>
            ))}
          </div>
          <Link to="/login?role=landlord" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700">
            <Icon name="home" size={18} />List your place
          </Link>
          </div>
        </div>
      </section>

      <section className="w-full py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-green-100 bg-white/95 p-5 shadow-sm sm:p-8">
          <h2 className="text-3xl font-bold tracking-tight text-green-950 sm:text-4xl">Where you can look</h2>
          <p className="mt-3 text-base leading-relaxed text-slate-700">Browse homes in cities and neighbourhoods across Zimbabwe.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {locations.map(([city, area]) => (
              <Link key={city} to={`/browse?city=${encodeURIComponent(city)}`} className="inline-flex min-h-11 flex-col items-start rounded-xl border border-green-100 bg-white px-4 py-2.5 text-sm font-semibold text-green-900 shadow-sm">
                <span className="order-2 pl-6 text-xs font-medium text-slate-600">{activeCityCounts ? activeCityCounts[normalizeLocation(city)] ? `${activeCityCounts[normalizeLocation(city)]} ${activeCityCounts[normalizeLocation(city)] === 1 ? 'home' : 'homes'}` : 'Coming soon' : 'Loading counts…'}</span>
                <span className="order-1 inline-flex items-center gap-2"><Icon name="map-pin" size={17} />{city}{area && <span className="text-slate-600">· {area}</span>}</span>
              </Link>
            ))}
          </div>
          </div>
        </div>
      </section>

      <section id="stay-safe" className="w-full py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-green-100 bg-white/95 p-5 shadow-sm sm:p-8">
          <h2 className="text-3xl font-bold tracking-tight text-green-950 sm:text-4xl">Stay safe when renting</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {safetyTips.map((tip) => (
              <li key={tip.text} className="flex items-start gap-3 rounded-xl border border-green-100 bg-white p-4 text-base leading-relaxed text-slate-700 shadow-sm">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><Icon name={tip.icon} size={18} /></span>
                {tip.text}
              </li>
            ))}
          </ul>
          </div>
        </div>
      </section>

      <section id="faq" className="w-full py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-green-100 bg-white/95 p-5 shadow-sm sm:p-8">
          <h2 className="text-3xl font-bold tracking-tight text-green-950 sm:text-4xl">Frequently asked questions</h2>
          <div className="mt-6 space-y-3">
            {questions.map(([question, answer]) => (
              <details key={question} className="group rounded-xl border border-green-100 bg-white p-4 shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-green-950">
                  {question}<Icon name="chevron-down" size={18} className="shrink-0 text-green-800 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-base leading-relaxed text-slate-700">{answer}</p>
              </details>
            ))}
          </div>
          </div>
        </div>
      </section>

      <section className="w-full py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-r from-green-950 via-green-900 to-emerald-900 p-7 text-white sm:p-10">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Ready to find or share a place?</h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white">Choose the account that fits what you need today.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link to="/login?role=renter" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-green-950"><Icon name="key" size={18} />I&apos;m looking for a place</Link>
              <Link to="/login?role=landlord" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/50 px-5 py-3 font-semibold text-white"><Icon name="home" size={18} />I have a place to let</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Landing
