export const STORAGE_KEY = 'vaulta:v1'

export const DEFAULT_SETTINGS = { currency: 'IDR' }

export const DEFAULT_REMINDER = {
  frequency: 'off',
  time: '09:00',
  weekday: 1,
  monthday: 1,
  lastNotifiedAt: null,
}

export const POCKETS = [
  {
    id: 'darurat',
    name: 'Dana Darurat',
    target: 20_000_000,
    icon: 'shield',
    note: 'Jaring pengaman enam bulan biaya hidup.',
    photo: null,
    reminder: { ...DEFAULT_REMINDER },
  },
  {
    id: 'liburan',
    name: 'Liburan',
    target: 8_000_000,
    icon: 'plane',
    note: 'Perjalanan akhir tahun.',
    photo: null,
    reminder: { ...DEFAULT_REMINDER },
  },
  {
    id: 'gadget',
    name: 'Gadget',
    target: 5_000_000,
    icon: 'device',
    note: 'Pengganti perangkat kerja.',
    photo: null,
    reminder: { ...DEFAULT_REMINDER },
  },
]

export function createDefaultPockets() {
  return POCKETS.map((pocket) => ({ ...pocket, reminder: { ...pocket.reminder } }))
}

const daysAgo = (days) => new Date(Date.now() - days * 86_400_000).toISOString()

// Tanggal relatif supaya estimasi tetap masuk akal kapan pun data contoh dimuat.
// Tiap entri ditandai sample agar bisa dihapus tanpa menyentuh setoran asli.
export function createSampleData() {
  return [
    { id: 's-1', pocketId: 'darurat', amount: 5_000_000, note: 'Sisihan gaji', at: daysAgo(96), sample: true },
    { id: 's-2', pocketId: 'liburan', amount: 2_200_000, note: 'Bonus proyek', at: daysAgo(74), sample: true },
    { id: 's-3', pocketId: 'darurat', amount: 4_400_000, note: 'Sisihan gaji', at: daysAgo(52), sample: true },
    { id: 's-4', pocketId: 'gadget', amount: 2_600_000, note: 'Penjualan lama', at: daysAgo(38), sample: true },
    { id: 's-5', pocketId: 'darurat', amount: 3_000_000, note: 'Sisihan gaji', at: daysAgo(21), sample: true },
    { id: 's-6', pocketId: 'liburan', amount: 1_000_000, note: 'Sisihan gaji', at: daysAgo(9), sample: true },
  ]
}
