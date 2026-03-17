import type { SearchResponse, Orientation, ColorFilter, OrderBy } from './types'

const isDev = import.meta.env.DEV
const ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY as string
const BASE = isDev ? 'https://api.unsplash.com' : '/api'
const UTM = 'utm_source=uns_editorial&utm_medium=referral'

export class RateLimitError extends Error {
  remaining: number
  limit: number
  constructor(remaining: number, limit: number) {
    super(`Rate limit exceeded (${remaining}/${limit})`)
    this.remaining = remaining
    this.limit = limit
  }
}

function headers(): Record<string, string> {
  if (isDev) {
    return {
      'Authorization': `Client-ID ${ACCESS_KEY}`,
      'Accept-Version': 'v1',
    }
  }
  return {}
}

async function handleResponse(res: Response): Promise<Response> {
  if (res.status === 403 || res.status === 429) {
    const remaining = parseInt(res.headers.get('X-Ratelimit-Remaining') || '0')
    const limit = parseInt(res.headers.get('X-Ratelimit-Limit') || '50')
    throw new RateLimitError(remaining, limit)
  }
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res
}

export async function searchPhotos(
  query: string,
  page: number = 1,
  orientation: Orientation = '',
  color: ColorFilter = '',
  orderBy: OrderBy = 'relevant',
  perPage: number = 20,
): Promise<SearchResponse> {
  const params = new URLSearchParams({
    query,
    page: String(page),
    per_page: String(perPage),
    order_by: orderBy,
  })
  if (orientation) params.set('orientation', orientation)
  if (color) params.set('color', color)

  const res = await fetch(`${BASE}/search/photos?${params}`, { headers: headers() })
  await handleResponse(res)
  return res.json()
}

export async function trackDownload(downloadLocation: string): Promise<void> {
  if (isDev) {
    await fetch(`${downloadLocation}?client_id=${ACCESS_KEY}`)
  } else {
    const params = new URLSearchParams({ url: downloadLocation })
    await fetch(`/api/track-download?${params}`)
  }
}

export async function getRandomPhoto(query: string = 'nature,city,landscape,architecture'): Promise<import('./types').UnsplashPhoto> {
  const params = new URLSearchParams({
    query,
    orientation: 'landscape',
    content_filter: 'high',
  })
  const res = await fetch(`${BASE}/photos/random?${params}`, { headers: headers() })
  await handleResponse(res)
  return res.json()
}

export function photoHtml(photo: { urls: { regular: string }, alt_description: string | null, user: { name: string, username: string } }): string {
  const alt = photo.alt_description || ''
  const imgSrc = photo.urls.regular
  const authorUrl = `https://unsplash.com/@${photo.user.username}?${UTM}`
  const unsplashUrl = `https://unsplash.com/?${UTM}`

  return `<img src="${imgSrc}" alt="${alt}" />\n<a href="${authorUrl}">${photo.user.name}</a> / <a href="${unsplashUrl}">Unsplash</a>`
}
