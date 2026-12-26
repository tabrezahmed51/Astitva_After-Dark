import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  FRAME_MAP,
  LOCAL_MODE_SENTINEL,
  MAX_PROMPT,
  STYLE_MAP,
  buildPrompt,
  normalizeSeed,
  resolveApiOrigin,
  validateApiOrigin,
} from '../src/adapter.ts'

const ALLOWED_STYLES = new Set([
  'Cinematic',
  'Fantasy',
  'Neon noir',
  'Fine art',
  'Sci-Fi',
  'Illustration',
  'Photographic',
  'Monochrome',
])
const ALLOWED_FRAMES = new Set(['16:9', '1:1', '4:5', '9:16', '3:2', '2:3', '4:3', '3:4'])

test('resolveApiOrigin lets explicit local mode override VITE_API_ORIGIN', () => {
  assert.equal(resolveApiOrigin(LOCAL_MODE_SENTINEL, 'https://api.example.com'), '')
  assert.equal(resolveApiOrigin(null, 'https://api.example.com/api/'), 'https://api.example.com')
  assert.equal(resolveApiOrigin('https://custom.example.com/', 'https://api.example.com'), 'https://custom.example.com')
})

test('validateApiOrigin enforces HTTPS except localhost', () => {
  assert.equal(validateApiOrigin(''), '')
  assert.equal(validateApiOrigin('https://api.example.com/api/'), 'https://api.example.com')
  assert.equal(validateApiOrigin('http://localhost:3000/'), 'http://localhost:3000')
  assert.equal(validateApiOrigin('http://127.0.0.1:3000'), 'http://127.0.0.1:3000')
  assert.equal(validateApiOrigin('http://api.example.com'), null)
  assert.equal(validateApiOrigin('https://user:pass@api.example.com'), null)
  assert.equal(validateApiOrigin('javascript:alert(1)'), null)
})

test('buildPrompt never exceeds backend maxPrompt even with longest style', () => {
  const longestStyle = 'Oil Painting (Realism, Old, 70s Pulp)'
  const prompt = buildPrompt('a'.repeat(MAX_PROMPT), longestStyle)
  assert.equal(prompt.length <= MAX_PROMPT, true)
  assert.equal(prompt.endsWith(`, ${longestStyle} style`), true)
  assert.equal(buildPrompt('rainy alley', 'No style'), 'rainy alley')
  assert.equal(buildPrompt('cinematic rainy alley', 'Cinematic'), 'cinematic rainy alley')
})

test('normalizeSeed converts negative and random values to null', () => {
  assert.equal(normalizeSeed(-1, false), null)
  assert.equal(normalizeSeed(42, true), null)
  assert.equal(normalizeSeed(Number.NaN, false), null)
  assert.equal(normalizeSeed(42.9, false), 42)
  assert.equal(normalizeSeed(999999999999, false), 2147483647)
})

test('every recipe style and UI style/frame maps to a valid backend value', () => {
  const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8')
  const stylesMatch = main.match(/const styles = \[(.*?)\]/)
  assert.ok(stylesMatch)
  const uiStyles = [...stylesMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1])
  for (const style of uiStyles) {
    assert.ok(ALLOWED_STYLES.has(STYLE_MAP[style]), `Missing or invalid STYLE_MAP entry for "${style}"`)
  }
  const recipeStyles = [...main.matchAll(/style:'([^']+)'/g)].map(m => m[1])
  for (const style of recipeStyles) {
    assert.ok(uiStyles.includes(style), `Recipe style "${style}" is not in UI styles array`)
  }
  for (const frame of Object.values(FRAME_MAP)) {
    assert.ok(ALLOWED_FRAMES.has(frame), `Invalid FRAME_MAP target "${frame}"`)
  }
})
