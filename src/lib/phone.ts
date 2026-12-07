export function normalizeZimPhone(input: string): string | null {
  let digits = input.trim().replace(/[\s()+-]/g, '').replaceAll('[', '').replaceAll(']', '')
  if (!/^\d+$/.test(digits)) return null

  if (digits.startsWith('00')) digits = digits.slice(2)
  if (/^0?7\d{8}$/.test(digits)) {
    return `263${digits.startsWith('0') ? digits.slice(1) : digits}`
  }
  if (/^263\d{9}$/.test(digits)) return digits
  if (digits.length >= 10 && digits.length <= 15) return digits
  return null
}

export function buildWhatsAppLink(
  phone: string,
  listingTitle: string,
  listingUrl: string,
): string | null {
  const digits = normalizeZimPhone(phone)
  if (!digits) return null

  const message = `Hi, I'm interested in your listing "${listingTitle}" on Mukoma Rent: ${listingUrl}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function formatZimPhone(input: string): string | null {
  const digits = normalizeZimPhone(input)
  if (!digits) return null
  if (digits.startsWith('263') && digits.length === 12) {
    return `+263 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
  }
  return `+${digits}`
}
