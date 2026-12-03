import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import AnimatedBackground from './AnimatedBackground'
import Navbar from './Navbar'

const currentYear = new Date().getFullYear()

function PageLayout({ children }: { children: ReactNode }) {
  const location = useLocation()

  return (
    <div className="relative isolate flex min-h-screen flex-col text-green-950">
      <AnimatedBackground />
      <Navbar />
      <div key={location.pathname} className="page-transition relative z-0 flex-1">{children}</div>
      <footer className="relative z-0 border-t border-green-900/20 bg-gradient-to-r from-green-950 via-green-900 to-emerald-950 px-4 py-6 text-center text-sm text-green-50/80">
        © {currentYear} Mukoma Rent · Find a place to call home.
      </footer>
    </div>
  )
}

export default PageLayout
