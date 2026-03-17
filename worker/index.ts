interface Env {
  UNSPLASH_ACCESS_KEY: string
}

const UNSPLASH_BASE = 'https://api.unsplash.com'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    // Only handle /api/* routes
    if (!url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 404 })
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS })
    }

    // Track download — special route
    if (url.pathname === '/api/track-download') {
      const downloadUrl = url.searchParams.get('url')
      if (!downloadUrl) {
        return new Response('{"error":"missing url"}', { status: 400, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } })
      }
      const res = await fetch(`${downloadUrl}?client_id=${env.UNSPLASH_ACCESS_KEY}`)
      return new Response(null, { status: res.status, headers: CORS_HEADERS })
    }

    // Strip /api prefix and proxy to Unsplash
    const unsplashPath = url.pathname.replace('/api', '')
    const unsplashUrl = `${UNSPLASH_BASE}${unsplashPath}${url.search}`

    const res = await fetch(unsplashUrl, {
      headers: {
        'Authorization': `Client-ID ${env.UNSPLASH_ACCESS_KEY}`,
        'Accept-Version': 'v1',
      },
    })

    const body = await res.text()
    return new Response(body, {
      status: res.status,
      headers: {
        'Content-Type': 'application/json',
        ...CORS_HEADERS,
      },
    })
  },
}
