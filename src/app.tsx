import { useState, useCallback } from 'preact/hooks'
import type { UnsplashPhoto, Orientation, ColorFilter, OrderBy } from './types'
import type { Lang } from './i18n'
import { t } from './i18n'
import { searchPhotos, getRandomPhoto, photoHtml, trackDownload, RateLimitError } from './api'
import { getFavorites, addFavorite, removeFavorite, isFavorite } from './favorites'
import { copyHtmlToClipboard } from './clipboard'

function BrutalButton({ onClick, children, variant = 'default', class: cls = '' }: {
  onClick?: () => void
  children: preact.ComponentChildren
  variant?: 'default' | 'yellow' | 'red' | 'gray'
  class?: string
}) {
  const colors = {
    default: 'bg-white text-black border-black hover:bg-black hover:text-white',
    yellow: 'bg-brutal-yellow text-black border-black hover:bg-black hover:text-brutal-yellow',
    red: 'bg-brutal-red text-white border-black hover:bg-black hover:text-brutal-red',
    gray: 'bg-brutal-gray text-white border-black hover:bg-black hover:text-brutal-gray',
  }
  return (
    <button
      onClick={onClick}
      class={`border-3 px-4 py-2 font-mono text-sm font-bold uppercase tracking-wider cursor-pointer transition-colors ${colors[variant]} ${cls}`}
    >
      {children}
    </button>
  )
}

function PhotoCard({ photo, lang, favIds, onToggleFav, onOpen }: {
  photo: UnsplashPhoto
  lang: Lang
  favIds: Set<string>
  onToggleFav: (photo: UnsplashPhoto) => void
  onOpen: (photo: UnsplashPhoto) => void
}) {
  const [copied, setCopied] = useState(false)
  const tr = t(lang)

  const handleCopy = useCallback(async () => {
    await trackDownload(photo.links.download_location)
    const html = photoHtml(photo)
    const ok = await copyHtmlToClipboard(html)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }, [photo])

  const isFav = favIds.has(photo.id)

  return (
    <div class="border-3 border-black bg-white break-inside-avoid mb-4">
      <div class="relative overflow-hidden">
        <img
          src={photo.urls.small}
          alt={photo.alt_description || ''}
          class="w-full block cursor-pointer"
          loading="lazy"
          style={{ backgroundColor: photo.color }}
          onClick={() => onOpen(photo)}
        />
        <button
          onClick={() => onToggleFav(photo)}
          class="absolute top-2 right-2 cursor-pointer hover:scale-125 transition-transform drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]"
          style={{ background: 'none', border: 'none', padding: 0 }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" stroke="#cc0000" stroke-width="2" fill={isFav ? '#cc0000' : 'none'}>
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>
      <div class="p-3 border-t-3 border-black">
        <div class="flex items-center gap-2 mb-2">
          <img
            src={photo.user.profile_image.small}
            alt={photo.user.name}
            class="w-6 h-6 border-2 border-black"
          />
          <a
            href={`https://unsplash.com/@${photo.user.username}?utm_source=uns_editorial&utm_medium=referral`}
            target="_blank"
            rel="noopener"
            class="font-bold text-xs text-black hover:text-brutal-red no-underline uppercase"
          >
            {photo.user.name}
          </a>
        </div>
        {photo.alt_description && (
          <p class="text-xs text-brutal-gray mb-2 line-clamp-2">{photo.alt_description}</p>
        )}
        <div class="flex gap-0">
          <BrutalButton
            variant={copied ? 'yellow' : 'default'}
            onClick={handleCopy}
            class="flex-1 !text-xs border-r-0"
          >
            {copied ? tr.copied : tr.copyHtml}
          </BrutalButton>
          <button
            onClick={async () => {
              await trackDownload(photo.links.download_location)
              const a = document.createElement('a')
              a.href = `${photo.urls.raw}&w=2560&dl`
              a.download = `${photo.id}.jpg`
              a.target = '_blank'
              a.click()
            }}
            class="border-3 border-black bg-white px-3 cursor-pointer hover:bg-black hover:text-white transition-colors"
            title="Download"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

function Filters({ lang, orientation, setOrientation, color, setColor, orderBy, setOrderBy }: {
  lang: Lang
  orientation: Orientation
  setOrientation: (v: Orientation) => void
  color: ColorFilter
  setColor: (v: ColorFilter) => void
  orderBy: OrderBy
  setOrderBy: (v: OrderBy) => void
}) {
  const tr = t(lang)

  const selectClass = 'border-3 border-black bg-white text-black font-mono text-xs font-bold px-3 py-2 uppercase cursor-pointer hover:bg-black hover:text-white transition-colors'

  return (
    <div class="flex flex-wrap gap-2">
      <select
        value={orientation}
        onChange={(e) => setOrientation((e.target as HTMLSelectElement).value as Orientation)}
        class={selectClass}
      >
        <option value="">{tr.orientation}: {tr.any}</option>
        <option value="landscape">{tr.landscape}</option>
        <option value="portrait">{tr.portrait}</option>
        <option value="squarish">{tr.squarish}</option>
      </select>

      <select
        value={color}
        onChange={(e) => setColor((e.target as HTMLSelectElement).value as ColorFilter)}
        class={selectClass}
      >
        <option value="">{tr.color}: {tr.any}</option>
        {Object.entries(tr.colorOptions).filter(([k]) => k !== 'any').map(([key, label]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </select>

      <select
        value={orderBy}
        onChange={(e) => setOrderBy((e.target as HTMLSelectElement).value as OrderBy)}
        class={selectClass}
      >
        <option value="relevant">{tr.sort}: {tr.relevant}</option>
        <option value="latest">{tr.sort}: {tr.latest}</option>
      </select>
    </div>
  )
}

function WallpaperOverlay({ photo, lang, onClose, onRandomize, onPrev, onNext, onToggleFav, favIds }: {
  photo: UnsplashPhoto
  lang: Lang
  onClose: () => void
  onRandomize?: () => void
  onPrev?: () => void
  onNext?: () => void
  onToggleFav: (photo: UnsplashPhoto) => void
  favIds: Set<string>
}) {
  const [copied, setCopied] = useState(false)
  const tr = t(lang)
  const isFav = favIds.has(photo.id)

  const handleCopy = useCallback(async () => {
    await trackDownload(photo.links.download_location)
    const html = photoHtml(photo)
    const ok = await copyHtmlToClipboard(html)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }, [photo])

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <img
        src={`${photo.urls.raw}&w=2560&q=80&auto=format`}
        alt={photo.alt_description || ''}
        class="absolute inset-0 w-full h-full object-contain"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

      {/* Top bar */}
      <div class="absolute top-0 left-0 right-0 p-4 flex gap-2 items-start">
        <BrutalButton variant="red" onClick={onClose}>
          {tr.close} [ESC]
        </BrutalButton>
        {onRandomize && (
          <BrutalButton variant="yellow" onClick={onRandomize}>
            {tr.randomize}
          </BrutalButton>
        )}
      </div>

      {/* Side arrows */}
      {onPrev && (
        <button
          onClick={onPrev}
          class="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-16 flex items-center justify-center border-3 border-white bg-black/60 text-white text-2xl font-bold cursor-pointer hover:bg-brutal-yellow hover:text-black hover:border-black transition-colors"
        >
          &lt;
        </button>
      )}
      {onNext && (
        <button
          onClick={onNext}
          class="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-16 flex items-center justify-center border-3 border-white bg-black/60 text-white text-2xl font-bold cursor-pointer hover:bg-brutal-yellow hover:text-black hover:border-black transition-colors"
        >
          &gt;
        </button>
      )}

      {/* Bottom bar */}
      <div class="absolute bottom-0 left-0 right-0 p-6 flex items-end justify-between">
        <div class="flex items-center gap-3">
          <img
            src={photo.user.profile_image.medium}
            alt={photo.user.name}
            class="w-12 h-12 border-3 border-white"
          />
          <div>
            <a
              href={`https://unsplash.com/@${photo.user.username}?utm_source=uns_editorial&utm_medium=referral`}
              target="_blank"
              rel="noopener"
              class="text-white font-bold text-lg uppercase no-underline hover:text-brutal-yellow"
            >
              {photo.user.name}
            </a>
            {photo.alt_description && (
              <p class="text-white/70 text-sm mt-1 max-w-md">{photo.alt_description}</p>
            )}
          </div>
        </div>
        <div class="flex gap-2 items-center">
          <button
            onClick={() => onToggleFav(photo)}
            class="cursor-pointer hover:scale-125 transition-transform drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]"
            style={{ background: 'none', border: 'none', padding: '8px' }}
          >
            <svg width="36" height="36" viewBox="0 0 24 24" stroke="#cc0000" stroke-width="2" fill={isFav ? '#cc0000' : 'none'}>
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
          <BrutalButton
            variant={copied ? 'yellow' : 'default'}
            onClick={handleCopy}
          >
            {copied ? tr.copied : tr.copyHtml}
          </BrutalButton>
          <button
            onClick={async () => {
              await trackDownload(photo.links.download_location)
              const a = document.createElement('a')
              a.href = `${photo.urls.raw}&w=2560&dl`
              a.download = `${photo.id}.jpg`
              a.target = '_blank'
              a.click()
            }}
            class="border-3 border-white bg-black/50 px-3 py-2 cursor-pointer hover:bg-brutal-yellow hover:border-black transition-colors text-white hover:text-black"
            title="Download"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

export function App() {
  const [lang, setLang] = useState<Lang>('pl')
  const [query, setQuery] = useState('')
  const [photos, setPhotos] = useState<UnsplashPhoto[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [showFavs, setShowFavs] = useState(false)
  const [favIds, setFavIds] = useState<Set<string>>(() => new Set(getFavorites().map(f => f.id)))
  const [wallpaper, setWallpaper] = useState<UnsplashPhoto | null>(null)
  const [wallpaperLoading, setWallpaperLoading] = useState(false)
  const [previewPhoto, setPreviewPhoto] = useState<UnsplashPhoto | null>(null)
  const [rateLimited, setRateLimited] = useState(false)

  // Filters
  const [orientation, setOrientation] = useState<Orientation>('')
  const [color, setColor] = useState<ColorFilter>('')
  const [orderBy, setOrderBy] = useState<OrderBy>('relevant')

  const tr = t(lang)

  const doSearch = useCallback(async (q: string, p: number, append: boolean = false) => {
    if (!q.trim()) return
    setLoading(true)
    setSearched(true)
    setShowFavs(false)
    try {
      setRateLimited(false)
      const res = await searchPhotos(q, p, orientation, color, orderBy)
      setPhotos(prev => append ? [...prev, ...res.results] : res.results)
      setTotalPages(res.total_pages)
      setPage(p)
    } catch (err) {
      if (err instanceof RateLimitError) setRateLimited(true)
      else console.error(err)
    } finally {
      setLoading(false)
    }
  }, [orientation, color, orderBy])

  const handleSearch = useCallback((e: Event) => {
    e.preventDefault()
    doSearch(query, 1)
  }, [query, doSearch])

  const handleLoadMore = useCallback(() => {
    doSearch(query, page + 1, true)
  }, [query, page, doSearch])

  const toggleFav = useCallback((photo: UnsplashPhoto) => {
    if (isFavorite(photo.id)) {
      removeFavorite(photo.id)
      setFavIds(prev => {
        const next = new Set(prev)
        next.delete(photo.id)
        return next
      })
    } else {
      addFavorite(photo)
      setFavIds(prev => new Set(prev).add(photo.id))
    }
  }, [])

  const handleRandomWallpaper = useCallback(async () => {
    setWallpaperLoading(true)
    try {
      setRateLimited(false)
      const photo = await getRandomPhoto()
      setWallpaper(photo)
    } catch (err) {
      if (err instanceof RateLimitError) setRateLimited(true)
      else console.error(err)
    } finally {
      setWallpaperLoading(false)
    }
  }, [])

  const favPhotos = showFavs ? getFavorites() : []
  const displayPhotos = showFavs ? favPhotos : photos

  return (
    <div class="min-h-screen">
      {/* HEADER */}
      <header class="border-b-3 border-black p-4">
        <div class="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <h1 class="text-2xl md:text-4xl font-bold tracking-tighter m-0 bg-brutal-yellow px-3 py-1 inline-block">
            {tr.title}
          </h1>
          <div class="flex gap-2">
            <BrutalButton
              variant="red"
              onClick={handleRandomWallpaper}
              class={wallpaperLoading ? 'animate-pulse' : ''}
            >
              {wallpaperLoading ? '...' : tr.randomWallpaper}
            </BrutalButton>
            <BrutalButton
              variant={showFavs ? 'yellow' : 'default'}
              onClick={() => setShowFavs(!showFavs)}
            >
              {showFavs ? tr.back : tr.favorites} ({favIds.size})
            </BrutalButton>
            <BrutalButton
              variant="gray"
              onClick={() => setLang(lang === 'pl' ? 'en' : 'pl')}
            >
              {lang === 'pl' ? 'EN' : 'PL'}
            </BrutalButton>
          </div>
        </div>
      </header>

      {/* SEARCH BAR */}
      {!showFavs && (
        <div class="border-b-3 border-black p-4">
          <div class="max-w-7xl mx-auto">
            <form onSubmit={handleSearch} class="flex gap-0 mb-3">
              <input
                type="text"
                value={query}
                onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
                placeholder={tr.searchPlaceholder}
                class="flex-1 border-3 border-black border-r-0 px-4 py-3 font-mono text-sm font-bold uppercase placeholder:text-brutal-gray focus:outline-none focus:bg-brutal-yellow/10"
              />
              <BrutalButton variant="yellow" class="border-l-0">
                {tr.search}
              </BrutalButton>
            </form>
            <Filters
              lang={lang}
              orientation={orientation}
              setOrientation={(v) => { setOrientation(v); if (searched) doSearch(query, 1) }}
              color={color}
              setColor={(v) => { setColor(v); if (searched) doSearch(query, 1) }}
              orderBy={orderBy}
              setOrderBy={(v) => { setOrderBy(v); if (searched) doSearch(query, 1) }}
            />
          </div>
        </div>
      )}

      {/* CONTENT */}
      <main class="max-w-7xl mx-auto p-4">
        {rateLimited && (
          <div class="border-3 border-black bg-brutal-red text-white p-4 mb-4">
            <p class="font-bold text-lg mb-1">{tr.rateLimitTitle}</p>
            <p class="text-sm">{tr.rateLimitMsg}</p>
          </div>
        )}

        {loading && !photos.length && (
          <div class="text-center py-20">
            <p class="text-2xl font-bold animate-pulse">{tr.downloading}</p>
          </div>
        )}

        {searched && !loading && !displayPhotos.length && !showFavs && (
          <div class="text-center py-20">
            <p class="text-2xl font-bold">{tr.noResults}</p>
          </div>
        )}

        {showFavs && !favPhotos.length && (
          <div class="text-center py-20">
            <p class="text-2xl font-bold">{tr.noFavorites}</p>
          </div>
        )}

        {displayPhotos.length > 0 && (
          <div class="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
            {displayPhotos.map(photo => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                lang={lang}
                favIds={favIds}
                onToggleFav={toggleFav}
                onOpen={setPreviewPhoto}
              />
            ))}
          </div>
        )}

        {!showFavs && page < totalPages && !loading && (
          <div class="text-center py-6">
            <BrutalButton variant="yellow" onClick={handleLoadMore}>
              {tr.loadMore}
            </BrutalButton>
          </div>
        )}

        {loading && photos.length > 0 && (
          <div class="text-center py-6">
            <p class="text-lg font-bold animate-pulse">{tr.downloading}</p>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer class="border-t-3 border-black p-4 mt-auto">
        <p class="text-center text-xs text-brutal-gray uppercase">
          Powered by <a href="https://unsplash.com/?utm_source=uns_editorial&utm_medium=referral" target="_blank" rel="noopener" class="text-black font-bold hover:text-brutal-red">Unsplash</a>
        </p>
      </footer>

      {/* PHOTO PREVIEW OVERLAY */}
      {previewPhoto && (() => {
        const idx = displayPhotos.findIndex(p => p.id === previewPhoto.id)
        return (
          <WallpaperOverlay
            photo={previewPhoto}
            lang={lang}
            onClose={() => setPreviewPhoto(null)}
            onPrev={idx > 0 ? () => setPreviewPhoto(displayPhotos[idx - 1]) : undefined}
            onNext={idx < displayPhotos.length - 1 ? () => setPreviewPhoto(displayPhotos[idx + 1]) : undefined}
            onToggleFav={toggleFav}
            favIds={favIds}
          />
        )
      })()}

      {/* WALLPAPER OVERLAY */}
      {wallpaper && (
        <WallpaperOverlay
          photo={wallpaper}
          lang={lang}
          onClose={() => setWallpaper(null)}
          onRandomize={handleRandomWallpaper}
          onToggleFav={toggleFav}
          favIds={favIds}
        />
      )}
    </div>
  )
}
