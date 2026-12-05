import {
  DEFAULT_REMINDER,
  DEFAULT_SETTINGS,
  createDefaultPockets,
  STORAGE_KEY,
} from './pockets'

export const CURRENCY_CODES = ['IDR', 'USD', 'SGD', 'EUR', 'JPY', 'MYR']
const ICONS = new Set(['shield', 'plane', 'device', 'piggy'])
const FREQUENCIES = new Set(['off', 'weekly', 'monthly'])
const MAX_PHOTO_LENGTH = 600_000

function cleanText(value, max) {
  return String(value ?? '').trim().slice(0, max)
}

export function sanitizeReminder(raw) {
  const reminder = raw && typeof raw === 'object' ? raw : {}
  const frequency = FREQUENCIES.has(reminder.frequency) ? reminder.frequency : 'off'
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time) ? reminder.time : '09:00'
  const weekday = Math.min(7, Math.max(1, Number(reminder.weekday) || 1))
  const monthday = Math.min(31, Math.max(1, Number(reminder.monthday) || 1))
  const notifiedAt = Date.parse(reminder.lastNotifiedAt)

  return {
    frequency,
    time,
    weekday,
    monthday,
    lastNotifiedAt: Number.isNaN(notifiedAt) ? null : new Date(notifiedAt).toISOString(),
  }
}

export function sanitizePocket(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = cleanText(raw.id, 64)
  const name = cleanText(raw.name, 40)
  const target = Number(raw.target)
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(id) || !name) return null
  if (!Number.isFinite(target) || target <= 0 || target > 1_000_000_000_000) return null

  const photo =
    typeof raw.photo === 'string' &&
    raw.photo.length <= MAX_PHOTO_LENGTH &&
    /^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(raw.photo)
      ? raw.photo
      : null

  return {
    id,
    name,
    target: Math.round(target),
    icon: ICONS.has(raw.icon) ? raw.icon : 'piggy',
    note: cleanText(raw.note, 80),
    photo,
    reminder: sanitizeReminder(raw.reminder ?? DEFAULT_REMINDER),
  }
}

export function sanitizePockets(list) {
  if (!Array.isArray(list)) return createDefaultPockets()
  const seen = new Set()
  const pockets = []
  for (const raw of list) {
    const pocket = sanitizePocket(raw)
    if (!pocket || seen.has(pocket.id)) continue
    seen.add(pocket.id)
    pockets.push(pocket)
  }
  return pockets.slice(0, 50)
}

export function sanitizeSettings(raw) {
  const currency = CURRENCY_CODES.includes(raw?.currency) ? raw.currency : DEFAULT_SETTINGS.currency
  return { currency }
}

export function sanitizeTransaction(entry) {
  if (!entry || typeof entry !== 'object') return null
  const pocketId = cleanText(entry.pocketId, 64)
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(pocketId)) return null
  const amount = Number(entry.amount)
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000_000) return null

  const at = Date.parse(entry.at)
  return {
    id: cleanText(entry.id, 100) || `${pocketId}-${at}-${amount}`,
    pocketId,
    amount: Math.round(amount),
    note: String(entry.note ?? '').slice(0, 80),
    at: Number.isNaN(at) ? new Date().toISOString() : new Date(at).toISOString(),
    sample: Boolean(entry.sample),
  }
}

export function sanitizeTransactions(list) {
  if (!Array.isArray(list)) return null
  return list.map(sanitizeTransaction).filter(Boolean)
}

export function sanitizeState(raw) {
  if (!raw || !Array.isArray(raw.transactions)) return null
  const pockets = sanitizePockets(raw.pockets)
  const pocketIds = new Set(pockets.map((pocket) => pocket.id))
  return {
    pockets,
    settings: sanitizeSettings(raw.settings),
    transactions: sanitizeTransactions(raw.transactions).filter((entry) => pocketIds.has(entry.pocketId)),
  }
}

export function loadState() {
  let raw
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return { ok: false, reason: 'Browser memblokir penyimpanan lokal.' }
  }

  if (!raw) return { ok: true, data: null }

  try {
    const data = sanitizeState(JSON.parse(raw))
    if (!data) return { ok: false, reason: 'Data tersimpan tidak dikenali.' }
    return { ok: true, data }
  } catch {
    return { ok: false, reason: 'Data tersimpan tidak bisa dibaca.' }
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, ...state }))
    return true
  } catch {
    return false
  }
}
