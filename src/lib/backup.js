import {
  sanitizePockets,
  sanitizeSettings,
  sanitizeTransactions,
} from './storage'

const MAX_ENTRIES = 5_000

export function createBackup({ transactions, pockets, settings }) {
  return JSON.stringify(
    {
      app: 'vaulta',
      version: 2,
      exportedAt: new Date().toISOString(),
      settings,
      pockets,
      transactions,
    },
    null,
    2,
  )
}

export function backupFilename(date = new Date()) {
  return `vaulta-${date.toISOString().slice(0, 10)}.json`
}

export function downloadText(text, filename) {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function readBackup(raw) {
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'Berkas bukan JSON yang valid.' }
  }

  if (!parsed || (!Array.isArray(parsed.transactions) && !Array.isArray(parsed.pockets))) {
    return { ok: false, reason: 'Berkas tidak berisi data Vaulta yang dikenali.' }
  }

  const rawTransactions = Array.isArray(parsed.transactions) ? parsed.transactions : []
  if (rawTransactions.length > MAX_ENTRIES) {
    return { ok: false, reason: 'Berkas berisi lebih dari 5.000 setoran.' }
  }

  const transactions = sanitizeTransactions(rawTransactions)
  const pockets = sanitizePockets(parsed.pockets)
  const pocketIds = new Set(pockets.map((pocket) => pocket.id))

  return {
    ok: true,
    transactions: transactions.filter((entry) => pocketIds.has(entry.pocketId)),
    pockets,
    settings: sanitizeSettings(parsed.settings),
  }
}
