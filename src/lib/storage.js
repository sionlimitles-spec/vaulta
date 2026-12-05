import { POCKETS, STORAGE_KEY } from './pockets'

const POCKET_IDS = new Set(POCKETS.map((pocket) => pocket.id))

export function sanitizeTransaction(entry) {
  if (!entry || !POCKET_IDS.has(entry.pocketId)) return null
  const amount = Number(entry.amount)
  if (!Number.isFinite(amount) || amount <= 0) return null

  const at = Date.parse(entry.at)
  return {
    id: String(entry.id ?? `${entry.pocketId}-${at}-${amount}`),
    pocketId: entry.pocketId,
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
  return {
    transactions: sanitizeTransactions(raw.transactions),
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
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
