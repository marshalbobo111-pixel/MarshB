import { useState } from 'react'

type ListingImageProps = {
  src?: string
  alt: string
  className?: string
  eager?: boolean
}

function ListingImage({ src, alt, className = '', eager = false }: ListingImageProps) {
  const [loadedSource, setLoadedSource] = useState('')
  const [failedSource, setFailedSource] = useState('')
  const isLoaded = Boolean(src) && loadedSource === src
  const hasFailed = !src || failedSource === src

  return (
    <div className={`relative aspect-[4/3] overflow-hidden bg-gray-100 ${className}`}>
      {!isLoaded && !hasFailed && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-gray-200" />}
      {hasFailed ? (
        <div className="absolute inset-0 grid place-items-center bg-gray-100 text-sm text-gray-500">
          Photo unavailable
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={eager ? 'high' : 'auto'}
          onLoad={() => setLoadedSource(src)}
          onError={() => setFailedSource(src)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  )
}

export default ListingImage
