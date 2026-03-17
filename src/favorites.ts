import type { UnsplashPhoto } from './types'

const STORAGE_KEY = 'unsplash-viewer-favorites'

export function getFavorites(): UnsplashPhoto[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function addFavorite(photo: UnsplashPhoto): UnsplashPhoto[] {
  const favs = getFavorites().filter(f => f.id !== photo.id)
  favs.unshift(photo)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favs))
  return favs
}

export function removeFavorite(id: string): UnsplashPhoto[] {
  const favs = getFavorites().filter(f => f.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favs))
  return favs
}

export function isFavorite(id: string): boolean {
  return getFavorites().some(f => f.id === id)
}
