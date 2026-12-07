export const propertyTypes = [
  { value: 'room', label: 'Room' },
  { value: 'cottage', label: 'Cottage' },
  { value: 'house', label: 'House' },
  { value: 'flat', label: 'Flat' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'townhouse', label: 'Townhouse' },
  { value: 'boarding_house', label: 'Boarding house' },
] as const

export type PropertyType = typeof propertyTypes[number]['value']

const propertyTypeLabels = new Map<string, string>(propertyTypes.map(({ value, label }) => [value, label]))

export function getPropertyTypeLabel(value: string): string {
  const knownLabel = propertyTypeLabels.get(value)
  if (knownLabel) return knownLabel
  const fallback = value.replace(/_/g, ' ')
  return fallback ? `${fallback[0].toUpperCase()}${fallback.slice(1)}` : ''
}
