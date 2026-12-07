const routeLoaders = {
  '/landlord': () => import('../LandlordDashboard'),
  '/renter': () => import('../RenterDashboard'),
  '/landlord/listings/new': () => import('../pages/ListingFormPage'),
  '/landlord/listings/edit': () => import('../pages/ListingFormPage'),
  '/landlord/listings/slots': () => import('../pages/ManageSlotsPage'),
  '/listings/detail': () => import('../pages/ListingDetailPage'),
  '/admin': () => import('../pages/AdminDashboardPage'),
  '/notifications': () => import('../pages/NotificationsPage'),
  '/not-found': () => import('../pages/NotFoundPage'),
}

export function prefetchRoute(pathname: string) {
  if (pathname === '/' || pathname === '/browse' || pathname === '/login' || pathname === '/signup') return
  if (pathname === '/landlord') return void routeLoaders['/landlord']()
  if (pathname === '/renter') return void routeLoaders['/renter']()
  if (pathname === '/admin') return void routeLoaders['/admin']()
  if (pathname === '/notifications') return void routeLoaders['/notifications']()
  if (/^\/landlord\/listings\/[^/]+\/edit$/.test(pathname)) {
    return void routeLoaders['/landlord/listings/edit']()
  }
  if (/^\/landlord\/listings\/[^/]+\/slots$/.test(pathname)) {
    return void routeLoaders['/landlord/listings/slots']()
  }
  if (/^\/landlord\/listings\/[^/]+\/?$/.test(pathname)) {
    return void routeLoaders['/landlord/listings/new']()
  }
  if (/^\/listings\/[^/]+$/.test(pathname)) return void routeLoaders['/listings/detail']()
  if (pathname !== '/') return void routeLoaders['/not-found']()
}
