import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { Link } from 'react-router-dom'
import { db } from '../firebase'
import type { Listing } from '../types'

const propertyPhotos = [
  {
    src: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=85',
  },
  {
    src: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85',
  },
  {
    src: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85',
  },
  {
    src: 'https://images.unsplash.com/photo-1600210491369-e753d80a41f3?auto=format&fit=crop&w=1000&q=85',
  },
]

const values = [
  {
    title: 'Verified landlords',
    description: 'Find confidence in a community that values trustworthy property owners.',
    icon: '✓',
  },
  {
    title: 'Book viewings online',
    description: 'Choose a time that suits you and send a viewing request in a few steps.',
    icon: '◷',
  },
  {
    title: 'Honest renter reviews',
    description: 'Learn from real experiences shared after completed viewings.',
    icon: '☆',
  },
  {
    title: 'Made for Zimbabwe',
    description: 'A simpler way to find and share homes across Zimbabwe.',
    icon: '⌂',
  },
]

function Landing() {
  const [activePhotoUrls, setActivePhotoUrls] = useState<string[]>([])
  const [activeHeroPhoto, setActiveHeroPhoto] = useState(0)

  useEffect(() => onSnapshot(
    query(collection(db, 'listings'), where('status', '==', 'active')),
    (snapshot) => {
      const urls = snapshot.docs
        .map((item) => item.data() as Omit<Listing, 'id'>)
        .map((listing) => listing.photoThumbs?.[0] ?? listing.photos[0])
        .filter((url): url is string => typeof url === 'string' && url.length > 0)
      setActivePhotoUrls(Array.from(new Set(urls)).slice(0, propertyPhotos.length))
    },
    (error) => {
      console.error('Unable to load landing photos.', error)
    },
  ), [])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setActiveHeroPhoto((current) => (current + 1) % propertyPhotos.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-value-card]'))
    if (!('IntersectionObserver' in window)) {
      cards.forEach((card) => card.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.15 })

    cards.forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [])

  const photosToShow = propertyPhotos.map((photo, index) => ({
    ...photo,
    src: activePhotoUrls[index] ?? photo.src,
  }))

  return (
    <main>
      <section className="relative isolate min-h-[610px] overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden bg-green-950">
          {photosToShow.map((photo, index) => (
            <img
              key={`${photo.src}-${index}`}
              src={photo.src}
              alt=""
              fetchPriority={index === 0 ? 'high' : 'auto'}
              loading={index === 0 ? 'eager' : 'lazy'}
              decoding="async"
              className={`hero-photo absolute inset-0 h-full w-full object-cover ${activeHeroPhoto === index ? 'opacity-100' : 'opacity-0'}`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-green-950/90 via-green-950/75 to-green-950/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-green-950/55 via-transparent to-green-950/10" />
        </div>

        <div className="mx-auto grid min-h-[610px] max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16 lg:py-24">
          <div className="max-w-3xl">
            <p className="fade-up inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100 backdrop-blur-md">
              A better way to find your place
            </p>
            <h1 className="fade-up fade-up-delay-1 mt-6 text-5xl font-bold leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Find a place that feels like{' '}
              <span className="bg-gradient-to-r from-lime-200 via-emerald-200 to-teal-100 bg-clip-text text-transparent">home.</span>
            </h1>
            <p className="fade-up fade-up-delay-2 mt-6 max-w-xl text-base leading-7 text-white/85 sm:text-lg">
              Mukoma Rent brings Zimbabwean renters and landlords together, with clear listings and viewings arranged on your terms.
            </p>
            <div className="fade-up fade-up-delay-2 mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/login?role=landlord" className="rounded-xl bg-green-700 px-5 py-3.5 text-center font-semibold text-white shadow-lg shadow-green-950/20 transition">
                Log in as a landlord
              </Link>
              <Link to="/login?role=renter" className="rounded-xl border border-white/40 bg-white/10 px-5 py-3.5 text-center font-semibold text-white backdrop-blur-md transition hover:bg-white/20">
                Log in as a renter
              </Link>
            </div>
            <p className="fade-up fade-up-delay-2 mt-5 text-sm text-white/80">
              New to Mukoma Rent? <Link to="/signup" className="font-semibold text-emerald-200 underline decoration-white/40 underline-offset-4 hover:text-white">Create an account</Link>
            </p>
          </div>

          <aside className="fade-up fade-up-delay-2 hidden rounded-3xl border border-white/25 bg-white/10 p-7 text-white shadow-2xl shadow-green-950/20 backdrop-blur-lg lg:block">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-100">A home, closer</p>
            <p className="mt-4 text-3xl font-semibold leading-tight">Browse confidently. View on your time.</p>
            <div className="mt-7 flex items-center gap-3 border-t border-white/20 pt-5">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald-300/20 text-xl text-emerald-100" aria-hidden="true">⌂</span>
              <p className="text-sm leading-6 text-white/80">Discover homes and connect directly with landlords across Zimbabwe.</p>
            </div>
          </aside>
        </div>

        <svg aria-hidden="true" className="absolute bottom-0 left-0 h-12 w-full translate-y-px sm:h-16" viewBox="0 0 1440 100" preserveAspectRatio="none">
          <path fill="rgb(255 255 255 / 55%)" d="M0 64 60 59C120 54 240 44 360 44S600 54 720 60s240 6 360 0 240-16 300-21l60-5v66H0Z" />
        </svg>
      </section>

      <section className="bg-white/55 px-4 py-14 backdrop-blur-md sm:px-6 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-green-800">A little more human</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-green-950 sm:text-4xl">What we’re known for</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value, index) => (
              <article
                key={value.title}
                data-value-card
                style={{ transitionDelay: `${index * 90}ms` }}
                className="value-card rounded-2xl border border-white/70 bg-white/65 p-5 shadow-lg shadow-green-950/5 backdrop-blur-md"
              >
                <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-white text-lg font-bold text-green-700">{value.icon}</span>
                <h3 className="mt-4 font-semibold text-green-950">{value.title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-700">{value.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}

export default Landing
