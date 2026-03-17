import type { SearchResponse, Orientation, ColorFilter, OrderBy } from './types'

const ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY as string
const BASE = 'https://api.unsplash.com'
const UTM = 'utm_source=unsplash_viewer&utm_medium=referral'

function headers() {
  return {
    Authorization: `Client-ID ${ACCESS_KEY}`,
    'Accept-Version': 'v1',
  }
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
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export async function trackDownload(downloadLocation: string): Promise<void> {
  await fetch(`${downloadLocation}?client_id=${ACCESS_KEY}`, { headers: headers() })
}

export async function getRandomPhoto(query: string = 'nature,city,landscape,architecture'): Promise<import('./types').UnsplashPhoto> {
  const params = new URLSearchParams({
    query,
    orientation: 'landscape',
    content_filter: 'high',
  })
  const res = await fetch(`${BASE}/photos/random?${params}`, { headers: headers() })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export function photoHtml(photo: { urls: { regular: string }, alt_description: string | null, user: { name: string, username: string } }): string {
  const alt = photo.alt_description || ''
  const imgSrc = photo.urls.regular
  const authorUrl = `https://unsplash.com/@${photo.user.username}?${UTM}`
  const unsplashUrl = `https://unsplash.com/?${UTM}`

  return `<img src="${imgSrc}" alt="${alt}" />\n<a href="${authorUrl}">${photo.user.name}</a> / <a href="${unsplashUrl}">Unsplash</a>`
}
