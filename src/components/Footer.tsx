import { Link } from 'react-router-dom'
import { Icon } from './Icon'

const currentYear = new Date().getFullYear()

function Footer({ signedIn, role }: { signedIn: boolean; role?: 'renter' | 'landlord' | 'admin' }) {
  return (
    <footer className={`relative z-0 border-t-4 border-emerald-700 bg-gradient-to-r from-green-950 via-green-900 to-green-950 px-4 pt-10 text-green-100 sm:px-6 sm:pt-12 lg:px-8 ${signedIn ? 'pb-24 md:pb-12' : 'pb-10 sm:pb-12'}`}>
      <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
        <section>
          <Link to="/" className="inline-flex items-center gap-3 rounded-lg text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-200">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-green-800 text-green-100 ring-1 ring-green-700"><Icon name="home" size={21} /></span>
            <span className="text-lg font-bold tracking-tight">Mukoma Rent</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-6 text-green-100">Find a place to call home across Zimbabwe, and meet the landlord in person.</p>
          <p className="mt-5 text-sm font-medium text-green-200">Made in Zimbabwe</p>
        </section>

        <nav aria-label="For renters">
          <h2 className="text-sm font-bold text-white">For renters</h2>
          <ul className="mt-4 space-y-3 text-sm text-green-100">
            {role !== 'landlord' && role !== 'admin' && <li><Link className="rounded-sm hover:text-white hover:underline focus-visible:outline" to="/browse">Browse homes</Link></li>}
            <li><Link className="rounded-sm hover:text-white hover:underline focus-visible:outline" to="/signup">Create an account</Link></li>
            <li><Link className="rounded-sm hover:text-white hover:underline focus-visible:outline" to="/login?role=renter">Log in as a renter</Link></li>
          </ul>
        </nav>

        <nav aria-label="For landlords">
          <h2 className="text-sm font-bold text-white">For landlords</h2>
          <ul className="mt-4 space-y-3 text-sm text-green-100">
            <li><Link className="rounded-sm hover:text-white hover:underline focus-visible:outline" to="/login?role=landlord">List your place</Link></li>
            <li><Link className="rounded-sm hover:text-white hover:underline focus-visible:outline" to="/login?role=landlord">Log in as a landlord</Link></li>
            <li><Link className="rounded-sm hover:text-white hover:underline focus-visible:outline" to="/login?role=landlord">Manage viewing times</Link></li>
          </ul>
        </nav>

        <nav aria-label="Help and safety">
          <h2 className="text-sm font-bold text-white">Help and safety</h2>
          <ul className="mt-4 space-y-3 text-sm text-green-100">
            <li><Link className="rounded-sm hover:text-white hover:underline focus-visible:outline" to="/#stay-safe">Stay safe when renting</Link></li>
            <li><Link className="rounded-sm hover:text-white hover:underline focus-visible:outline" to="/#faq">Frequently asked questions</Link></li>
            <li>
              <Link className="rounded-sm hover:text-white hover:underline focus-visible:outline" to="/browse">Report a listing</Link>
              <p className="mt-1 text-xs leading-5 text-green-200">Open any listing and use its report option.</p>
            </li>
          </ul>
        </nav>
      </div>
      <p className="mx-auto mt-9 max-w-6xl border-t border-green-700/80 pt-5 text-xs text-green-200">© {currentYear} Mukoma Rent</p>
    </footer>
  )
}

export default Footer
