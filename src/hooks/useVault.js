import { useCallback, useEffect, useMemo, useState } from 'react'
import { POCKETS, createSampleData } from '../lib/pockets'
import { loadState, saveState } from '../lib/storage'
import { formatMonthYear, percentOf } from '../lib/format'

const DAY = 86_400_000
const TWO_WEEKS = 14 * DAY
const MONTH = 30.44 * DAY

function estimateFor(items, balance, target) {
  if (balance >= target) return { kind: 'done', label: 'Target tercapai' }
  if (!items.length) return { kind: 'empty', label: 'Belum bisa dihitung' }

  const timestamps = items.map((item) => Date.parse(item.at)).filter(Number.isFinite)
  if (!timestamps.length) return { kind: 'empty', label: 'Belum bisa dihitung' }

  const span = Date.now() - Math.min(...timestamps)
  if (span < TWO_WEEKS) return { kind: 'empty', label: 'Butuh 14 hari data' }

  const monthlyRate = balance / (span / MONTH)
  if (monthlyRate <= 0) return { kind: 'empty', label: 'Belum bisa dihitung' }

  const monthsLeft = (target - balance) / monthlyRate
  if (monthsLeft > 1200) return { kind: 'far', label: 'Lebih dari 100 tahun' }

  return {
    kind: 'date',
    label: formatMonthYear(new Date(Date.now() + monthsLeft * MONTH)),
    monthsLeft,
  }
}

function buildSummary(transactions) {
  const grouped = new Map(POCKETS.map((pocket) => [pocket.id, []]))
  for (const entry of transactions) {
    grouped.get(entry.pocketId)?.push(entry)
  }

  const pockets = POCKETS.map((pocket) => {
    const items = grouped.get(pocket.id)
    const balance = items.reduce((sum, item) => sum + item.amount, 0)
    return {
      ...pocket,
      balance,
      percent: percentOf(balance, pocket.target),
      estimate: estimateFor(items, balance, pocket.target),
      deposits: items.length,
    }
  })

  const total = pockets.reduce((sum, pocket) => sum + pocket.balance, 0)
  const totalTarget = pockets.reduce((sum, pocket) => sum + pocket.target, 0)

  return { pockets, total, totalTarget, totalPercent: percentOf(total, totalTarget) }
}

export function useVault() {
  const [boot] = useState(loadState)
  const [status, setStatus] = useState(boot.ok ? 'loading' : 'error')
  const [transactions, setTransactions] = useState(() => boot.data?.transactions ?? [])
  const [storageError, setStorageError] = useState(null)

  useEffect(() => {
    if (!boot.ok) return undefined
    const frame = requestAnimationFrame(() => setStatus('ready'))
    return () => cancelAnimationFrame(frame)
  }, [boot])

  useEffect(() => {
    if (status !== 'ready') return
    const saved = saveState({ transactions })
    setStorageError(saved ? null : 'Perubahan tidak bisa disimpan di perangkat ini.')
  }, [transactions, status])

  const addTransaction = useCallback(({ amount, note, pocketId }) => {
    const entry = {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      pocketId,
      amount: Math.round(amount),
      note: note?.trim().slice(0, 80) || 'Setoran',
      at: new Date().toISOString(),
      sample: false,
    }
    setTransactions((previous) => [entry, ...previous])
    return entry
  }, [])

  const loadSample = useCallback(() => {
    const sample = createSampleData()
    // Entri contoh lama diganti, setoran asli tetap dipertahankan.
    setTransactions((previous) => [...sample, ...previous.filter((entry) => !entry.sample)])
  }, [])

  const clearSample = useCallback(() => {
    setTransactions((previous) => previous.filter((entry) => !entry.sample))
  }, [])

  const clearAll = useCallback(() => {
    setTransactions([])
  }, [])

  const removeTransaction = useCallback(
    (id) => {
      const target = transactions.find((entry) => entry.id === id) ?? null
      setTransactions((previous) => previous.filter((entry) => entry.id !== id))
      return target
    },
    [transactions],
  )

  const restoreTransaction = useCallback((entry) => {
    setTransactions((previous) =>
      previous.some((item) => item.id === entry.id) ? previous : [...previous, entry],
    )
  }, [])

  const importTransactions = useCallback(
    (entries) => {
      const existing = new Set(transactions.map((entry) => entry.id))
      const seen = new Set()
      const fresh = []

      for (const entry of entries) {
        if (existing.has(entry.id) || seen.has(entry.id)) continue
        seen.add(entry.id)
        fresh.push(entry)
      }

      setTransactions((previous) => [...previous, ...fresh])
      return { added: fresh.length, skipped: entries.length - fresh.length }
    },
    [transactions],
  )

  const summary = useMemo(() => buildSummary(transactions), [transactions])
  const sortedTransactions = useMemo(
    () => [...transactions].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
    [transactions],
  )
  const sampleCount = useMemo(
    () => transactions.reduce((count, entry) => count + (entry.sample ? 1 : 0), 0),
    [transactions],
  )

  return {
    status,
    bootError: boot.ok ? null : boot.reason,
    storageError,
    transactions: sortedTransactions,
    sampleCount,
    realCount: transactions.length - sampleCount,
    summary,
    addTransaction,
    removeTransaction,
    restoreTransaction,
    importTransactions,
    loadSample,
    clearSample,
    clearAll,
  }
}
