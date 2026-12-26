export const API_ORIGIN_KEY = 'astitva-api-origin'
export const LOCAL_MODE_SENTINEL = 'local'
export const MAX_PROMPT = 1000

export const FRAME_MAP: Record<string, string> = {
  Portrait: '4:5',
  Square: '1:1',
  Landscape: '16:9',
  'Square HD': '1:1',
}

export const STYLE_MAP: Record<string, string> = {
  'True Skin — Photoreal': 'Photographic',
  'Casual Photo': 'Photographic',
  'Professional Photo': 'Photographic',
  '1920s–1990s Photo': 'Photographic',
  'Painted Anime': 'Illustration',
  'Anime (Drawn, Screencap, Cute, Soft)': 'Illustration',
  'Studio Ghibli': 'Illustration',
  'Vintage/Franco-Belgian/Tintin Comic': 'Illustration',
  'Pixel Art': 'Illustration',
  'Manga': 'Monochrome',
  'Pencil': 'Monochrome',
  'Tattoo Design': 'Monochrome',
  'Icons': 'Illustration',
  'Maps': 'Illustration',
  'Crayon': 'Illustration',
  'Cartoon': 'Illustration',
  'Claymation': 'Illustration',
  '3D/2D Disney Character': 'Illustration',
  'Digital Painting': 'Fine art',
  'Oil Painting (Realism, Old, 70s Pulp)': 'Fine art',
  'Watercolor': 'Fine art',
  'Traditional Japanese': 'Fine art',
  'Nihonga': 'Fine art',
  'Concept Art': 'Fantasy',
  'Fantasy Painting/Landscape/Portrait': 'Fantasy',
  'MTG Card': 'Fantasy',
  'Cinematic': 'Cinematic',
  'No style': 'Cinematic',
}

const normalizeOrigin = (value: string) => value.trim().replace(/\/+$/, '').replace(/\/api$/, '')

export function resolveApiOrigin(stored: string | null | undefined, envOrigin: string | undefined): string {
  if (stored === LOCAL_MODE_SENTINEL) return ''
  return normalizeOrigin(stored || envOrigin || '')
}

export function validateApiOrigin(input: string): string | null {
  const cleaned = normalizeOrigin(input)
  if (!cleaned) return ''
  try {
    const parsed = new URL(cleaned)
    if (parsed.username || parsed.password) return null
    const isLocalHttp = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    if (parsed.protocol !== 'https:' && !isLocalHttp) return null
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '').replace(/\/api$/, '')}`
  } catch {
    return null
  }
}

export function buildPrompt(rawPrompt: string, rawStyle: string, maxLen = MAX_PROMPT): string {
  const base = rawPrompt.trim()
  if (!rawStyle || rawStyle === 'No style' || base.toLowerCase().includes(rawStyle.toLowerCase())) {
    return base.slice(0, maxLen)
  }
  const suffix = `, ${rawStyle} style`
  if (suffix.length >= maxLen) return base.slice(0, maxLen)
  return `${base.slice(0, maxLen - suffix.length).trimEnd()}${suffix}`
}

export function normalizeSeed(rawSeed: number, randomMode: boolean): number | null {
  if (randomMode || !Number.isFinite(rawSeed) || rawSeed < 0) return null
  return Math.min(2147483647, Math.floor(rawSeed))
}
