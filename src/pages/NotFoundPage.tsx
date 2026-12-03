import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-4 py-12 text-center">
      <p className="text-sm font-semibold text-green-700">404 · Page not found</p>
      <h1 className="mt-2 text-3xl font-bold text-green-950">This page isn’t here</h1>
      <p className="mt-3 text-sm text-gray-600">The link may be incorrect, or the page may have moved.</p>
      <Link to="/browse" className="mt-6 rounded-lg bg-green-600 px-5 py-3 text-sm font-semibold text-white hover:bg-green-700">
        Browse homes
      </Link>
    </main>
  )
}

export default NotFoundPage
