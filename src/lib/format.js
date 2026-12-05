const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const plainNumber = new Intl.NumberFormat('id-ID')
const dayMonth = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })
const monthYear = new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' })

const DAY = 86_400_000

export function formatRupiah(value) {
  const safe = Number.isFinite(value) ? value : 0
  return rupiah.format(safe)
}

export function formatNumber(value) {
  return plainNumber.format(value)
}

export function parseDigits(text) {
  const digits = String(text).replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

export function formatDay(isoDate) {
  const date = new Date(isoDate)
  const today = new Date()
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.round((startOfToday - startOfDate) / DAY)

  if (diffDays === 0) return 'Hari ini'
  if (diffDays === 1) return 'Kemarin'
  return dayMonth.format(date)
}

export function formatMonthYear(date) {
  return monthYear.format(date)
}

export function percentOf(balance, target) {
  if (!target || target <= 0) return 0
  return Math.min(100, Math.round((balance / target) * 100))
}
