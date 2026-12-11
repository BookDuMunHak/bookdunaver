import { useEffect, useState } from 'react'
import type { Asset } from '../types/post'

export function AssetImage({asset, alt, className}: {asset?: Asset; alt: string; className?: string}) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!asset) return
    const next = URL.createObjectURL(asset.blob)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [asset])
  return asset && url ? <img src={url} alt={alt} className={className} /> : null
}
