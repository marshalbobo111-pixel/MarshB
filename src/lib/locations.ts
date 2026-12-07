export type SupportedLocation = {
  city: string
  suburbs: string[]
}

export const supportedLocations: SupportedLocation[] = [
  { city: 'Harare', suburbs: ['Borrowdale', 'Avondale', 'Mbare'] },
  { city: 'Bulawayo', suburbs: ['Hillside'] },
  { city: 'Mutare', suburbs: ['Fairbridge Park'] },
  { city: 'Gweru', suburbs: ['Mkoba'] },
  { city: 'Masvingo', suburbs: ['Rujeko'] },
  { city: 'Kadoma', suburbs: ['Riverside'] },
  { city: 'Chinhoyi', suburbs: ['Coldstream'] },
  { city: 'Victoria Falls', suburbs: ['Chinotimba'] },
  { city: 'Kwekwe', suburbs: [] },
  { city: 'Kariba', suburbs: [] },
  { city: 'Bindura', suburbs: [] },
  { city: 'Marondera', suburbs: [] },
  { city: 'Rusape', suburbs: [] },
  { city: 'Chegutu', suburbs: [] },
  { city: 'Hwange', suburbs: [] },
  { city: 'Beitbridge', suburbs: [] },
  { city: 'Zvishavane', suburbs: [] },
]

export function normalizeLocation(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function canonicalCity(value: string): string | undefined {
  const normalized = normalizeLocation(value)
  return supportedLocations.find((location) => normalizeLocation(location.city) === normalized)?.city
}

export function displayCity(value: string): string {
  return canonicalCity(value) ?? value.trim()
}

export function displaySuburb(city: string, suburb: string): string {
  const location = supportedLocations.find((item) => normalizeLocation(item.city) === normalizeLocation(city))
  return location?.suburbs.find((item) => normalizeLocation(item) === normalizeLocation(suburb)) ?? suburb.trim()
}
