import { sanitizeTransactions } from './storage'

const MAX_ENTRIES = 5_000

export function createBackup(transactions) {
  return JSON.stringify(
    {
      app: 'vaulta',
      version: 1,
      exportedAt: new Date().toISOString(),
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

  if (!parsed || !Array.isArray(parsed.transactions)) {
    return { ok: false, reason: 'Berkas tidak berisi daftar setoran Vaulta.' }
  }

  if (parsed.transactions.length > MAX_ENTRIES) {
    return { ok: false, reason: 'Berkas berisi lebih dari 5.000 setoran.' }
  }

  const transactions = sanitizeTransactions(parsed.transactions)
  if (!transactions.length) {
    return { ok: false, reason: 'Tidak ada setoran yang bisa dibaca dari berkas ini.' }
  }

  return { ok: true, transactions }
}
