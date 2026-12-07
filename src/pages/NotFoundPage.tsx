import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import PageHeader from '../components/PageHeader'
import { Icon } from '../components/Icon'

function NotFoundPage() {
  const { profile } = useAuth()
  const homePath = profile?.role === 'landlord' ? '/landlord' : profile?.role === 'admin' ? '/admin' : '/browse'
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-4 py-12 text-center">
      <div className="grid h-20 w-20 place-items-center rounded-2xl bg-green-100 text-green-700"><Icon name="map-pin" size={40} /></div>
      <PageHeader icon="search" eyebrow="404 · Page not found" title="This page isn’t here" subtitle="The link may be incorrect, or the page may have moved." />
      <Link to={homePath} className="mt-6 rounded-lg bg-green-600 px-5 py-3 text-sm font-semibold text-white hover:bg-green-700">
        <span className="inline-flex items-center gap-2"><Icon name="home" size={18} />Back to home</span>
      </Link>
    </main>
  )
}

export default NotFoundPage
