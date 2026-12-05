const CURRENCY_LOCALES = {
  IDR: 'id-ID',
  USD: 'en-US',
  SGD: 'en-SG',
  EUR: 'de-DE',
  JPY: 'ja-JP',
  MYR: 'ms-MY',
}

export const CURRENCIES = [
  { code: 'IDR', label: 'Rupiah (IDR)' },
  { code: 'USD', label: 'Dolar AS (USD)' },
  { code: 'SGD', label: 'Dolar Singapura (SGD)' },
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'JPY', label: 'Yen Jepang (JPY)' },
  { code: 'MYR', label: 'Ringgit Malaysia (MYR)' },
]

export const CURRENCY_SYMBOLS = {
  IDR: 'Rp',
  USD: '$',
  SGD: 'S$',
  EUR: '€',
  JPY: '¥',
  MYR: 'RM',
}

const moneyFormatters = new Map()
const plainNumber = new Intl.NumberFormat('id-ID')
const dayMonth = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })
const estimateDate = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const DAY = 86_400_000

export function formatMoney(value, currency = 'IDR') {
  const code = CURRENCY_LOCALES[currency] ? currency : 'IDR'
  if (!moneyFormatters.has(code)) {
    moneyFormatters.set(
      code,
      new Intl.NumberFormat(CURRENCY_LOCALES[code], {
        style: 'currency',
        currency: code,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }),
    )
  }
  return moneyFormatters.get(code).format(Number.isFinite(value) ? value : 0)
}

export function formatRupiah(value) {
  return formatMoney(value, 'IDR')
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
  return estimateDate.format(date)
}

export function percentOf(balance, target) {
  if (!target || target <= 0) return 0
  return Math.min(100, Math.round((balance / target) * 100))
}
