type ImgBBPayload = {
  data?: {
    url?: unknown
    medium?: { url?: unknown }
    thumb?: { url?: unknown }
  }
  error?: {
    message?: unknown
  }
}

export type UploadedImage = {
  full: string
  medium: string
  thumb: string
}

function isImgBBPayload(value: unknown): value is ImgBBPayload {
  return typeof value === 'object' && value !== null
}

async function compressImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('This image could not be opened. Try a different image file.')
  }

  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Your browser could not prepare this image for upload.')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Your browser could not compress this image.'))
        },
        'image/jpeg',
        0.8,
      )
    })
  } finally {
    bitmap.close()
  }
}

function responseUrl(value: unknown) {
  if (typeof value !== 'object' || value === null || !('url' in value)) return undefined
  return typeof value.url === 'string' ? value.url : undefined
}

export async function uploadImage(file: File): Promise<UploadedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose an image file to upload.')
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Each image must be 5 MB or smaller.')
  }

  const apiKey = import.meta.env.VITE_IMGBB_API_KEY.trim()
  if (!apiKey) {
    throw new Error('Image uploads are not configured. Add VITE_IMGBB_API_KEY to your environment.')
  }

  const compressedImage = await compressImage(file)
  const formData = new FormData()
  formData.append('image', compressedImage, `${file.name.replace(/\.[^.]+$/, '') || 'image'}.jpg`)

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
    { method: 'POST', body: formData },
  )

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new Error('The image service returned an unreadable response.')
  }

  if (!response.ok || !isImgBBPayload(payload)) {
    throw new Error('Image upload failed. Please try again.')
  }

  const data = payload.data
  const full = data?.url
  if (typeof full !== 'string') {
    const message = payload.error?.message
    throw new Error(
      typeof message === 'string' ? message : 'Image upload failed. Please try again.',
    )
  }

  return {
    full,
    medium: responseUrl(data?.medium) ?? full,
    thumb: responseUrl(data?.thumb) ?? full,
  }
}
