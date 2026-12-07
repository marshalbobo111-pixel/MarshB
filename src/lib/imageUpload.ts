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

export type UploadImageOptions = {
  signal?: AbortSignal
  onProgress?: (percentage: number) => void
}

function isImgBBPayload(value: unknown): value is ImgBBPayload {
  return typeof value === 'object' && value !== null
}

type DecodedImage = {
  source: CanvasImageSource
  width: number
  height: number
  cleanup: () => void
}

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      }
    } catch {
      // Some image formats are unsupported by createImageBitmap; try an HTML image.
    }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.decoding = 'async'
    image.src = objectUrl
    await image.decode()
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    }
  } catch {
    URL.revokeObjectURL(objectUrl)
    throw new Error('This image could not be opened. Try a different image file.')
  }
}

async function compressImage(file: File): Promise<Blob> {
  if (file.size < 300 * 1024) return file

  const image = await decodeImage(file)
  try {
    const scale = Math.min(1, 1280 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Your browser could not prepare this photo for upload.')
    context.drawImage(image.source, 0, 0, canvas.width, canvas.height)

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Your browser could not shrink this photo.'))
        },
        'image/jpeg',
        0.72,
      )
    })
  } finally {
    image.cleanup()
  }
}

function responseUrl(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null || !('url' in value)) return undefined
  return typeof value.url === 'string' ? value.url : undefined
}

function uploadWithXhr(
  formData: FormData,
  apiKey: string,
  options: UploadImageOptions,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const signal = options.signal
    const cleanup = () => signal?.removeEventListener('abort', handleAbort)
    const handleAbort = () => {
      xhr.abort()
      cleanup()
      reject(new Error('Photo upload cancelled.'))
    }

    if (signal?.aborted) {
      reject(new Error('Photo upload cancelled.'))
      return
    }

    xhr.open('POST', `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`)
    xhr.responseType = 'json'
    xhr.timeout = 60_000
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        options.onProgress?.(Math.round((event.loaded / event.total) * 100))
      }
    }
    xhr.onload = () => {
      cleanup()
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr.response)
      } else {
        reject(new Error('The image service could not accept this photo.'))
      }
    }
    xhr.onerror = () => {
      cleanup()
      reject(new Error('A network problem interrupted the photo upload.'))
    }
    xhr.ontimeout = () => {
      cleanup()
      reject(new Error('The photo upload took too long. Check your connection and try again.'))
    }
    xhr.onabort = () => {
      cleanup()
    }
    signal?.addEventListener('abort', handleAbort, { once: true })
    xhr.send(formData)
  })
}

function delay(milliseconds: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Photo upload cancelled.'))
      return
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }, milliseconds)
    const abort = () => {
      window.clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
      reject(new Error('Photo upload cancelled.'))
    }
    signal?.addEventListener('abort', abort, { once: true })
  })
}

export async function uploadImage(
  file: File,
  options: UploadImageOptions = {},
): Promise<UploadedImage> {
  const startedAt = performance.now()
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose an image file to upload.')
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Each photo must be 10 MB or smaller.')
  }
  if (options.signal?.aborted) throw new Error('Photo upload cancelled.')

  const apiKey = import.meta.env.VITE_IMGBB_API_KEY.trim()
  if (!apiKey) {
    throw new Error('Image uploads are not configured. Add VITE_IMGBB_API_KEY to your environment.')
  }

  const compressedImage = await compressImage(file)
  if (options.signal?.aborted) throw new Error('Photo upload cancelled.')

  const formData = new FormData()
  const filename = compressedImage === file
    ? file.name
    : `${file.name.replace(/\.[^.]+$/, '') || 'image'}.jpg`
  formData.append('image', compressedImage, filename)

  let payload: unknown
  let lastError: unknown = new Error('Photo upload failed. Please try again.')
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      payload = await uploadWithXhr(formData, apiKey, options)
      lastError = null
      break
    } catch (error) {
      lastError = error
      if (options.signal?.aborted) throw new Error('Photo upload cancelled.')
      if (attempt < 2) await delay(350 * (attempt + 1), options.signal)
    }
  }

  if (lastError) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Photo upload failed. Please try again.')
  }
  if (!isImgBBPayload(payload)) {
    throw new Error('The image service returned an unreadable response.')
  }

  const data = payload.data
  const full = data?.url
  if (typeof full !== 'string') {
    const message = payload.error?.message
    throw new Error(typeof message === 'string' ? message : 'Photo upload failed. Please try again.')
  }

  options.onProgress?.(100)
  console.debug(`Mukoma image upload completed in ${Math.round(performance.now() - startedAt)}ms`)
  return {
    full,
    medium: responseUrl(data?.medium) ?? full,
    thumb: responseUrl(data?.thumb) ?? full,
  }
}
