export interface UnsplashPhoto {
  id: string
  description: string | null
  alt_description: string | null
  width: number
  height: number
  color: string
  blur_hash: string | null
  urls: {
    raw: string
    full: string
    regular: string
    small: string
    thumb: string
  }
  links: {
    html: string
    download_location: string
  }
  user: {
    name: string
    username: string
    profile_image: {
      small: string
      medium: string
    }
    links: {
      html: string
    }
  }
  likes: number
  created_at: string
}

export interface SearchResponse {
  total: number
  total_pages: number
  results: UnsplashPhoto[]
}

export type Orientation = '' | 'landscape' | 'portrait' | 'squarish'
export type ColorFilter = '' | 'black_and_white' | 'black' | 'white' | 'yellow' | 'orange' | 'red' | 'purple' | 'magenta' | 'green' | 'teal' | 'blue'
export type OrderBy = 'relevant' | 'latest'
