import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_SETTINGS,
  createDefaultPockets,
  createSampleData,
} from '../lib/pockets'
import { loadState, sanitizePocket, saveState } from '../lib/storage'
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

function buildSummary(transactions, pockets) {
  const grouped = new Map(pockets.map((pocket) => [pocket.id, []]))
  for (const entry of transactions) {
    grouped.get(entry.pocketId)?.push(entry)
  }

  const summaries = pockets.map((pocket) => {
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

  const total = summaries.reduce((sum, pocket) => sum + pocket.balance, 0)
  const totalTarget = summaries.reduce((sum, pocket) => sum + pocket.target, 0)

  return { pockets: summaries, total, totalTarget, totalPercent: percentOf(total, totalTarget) }
}

function makePocketId() {
  const suffix = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
  return `pocket-${suffix}`
}

export function useVault() {
  const [boot] = useState(loadState)
  const [status, setStatus] = useState(boot.ok ? 'loading' : 'error')
  const [transactions, setTransactions] = useState(() => boot.data?.transactions ?? [])
  const [pockets, setPockets] = useState(() => boot.data?.pockets ?? createDefaultPockets())
  const [settings, setSettings] = useState(() => boot.data?.settings ?? DEFAULT_SETTINGS)
  const [storageError, setStorageError] = useState(null)

  useEffect(() => {
    if (!boot.ok) return undefined
    const frame = requestAnimationFrame(() => setStatus('ready'))
    return () => cancelAnimationFrame(frame)
  }, [boot])

  useEffect(() => {
    if (status !== 'ready') return
    const saved = saveState({ transactions, pockets, settings })
    setStorageError(saved ? null : 'Perubahan tidak bisa disimpan di perangkat ini.')
  }, [transactions, pockets, settings, status])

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

  const addPocket = useCallback((payload) => {
    const pocket = sanitizePocket({ ...payload, id: makePocketId() })
    if (!pocket) return null
    setPockets((previous) => [...previous, pocket])
    return pocket
  }, [])

  const updatePocket = useCallback((id, payload) => {
    const pocket = sanitizePocket({ ...payload, id })
    if (!pocket) return null
    setPockets((previous) => previous.map((item) => (item.id === id ? pocket : item)))
    return pocket
  }, [])

  const removePocket = useCallback(
    (id) => {
      if (pockets.length <= 1 || transactions.some((entry) => entry.pocketId === id)) return false
      setPockets((previous) => previous.filter((pocket) => pocket.id !== id))
      return true
    },
    [pockets.length, transactions],
  )

  const updateCurrency = useCallback((currency) => {
    setSettings({ currency })
  }, [])

  const markReminderNotified = useCallback((id, at) => {
    setPockets((previous) =>
      previous.map((pocket) =>
        pocket.id === id
          ? { ...pocket, reminder: { ...pocket.reminder, lastNotifiedAt: at } }
          : pocket,
      ),
    )
  }, [])

  const loadSample = useCallback(() => {
    const sample = createSampleData()
    setPockets((previous) => {
      const ids = new Set(previous.map((pocket) => pocket.id))
      const missing = createDefaultPockets().filter((pocket) => !ids.has(pocket.id))
      return [...previous, ...missing]
    })
    // Entri contoh lama diganti, setoran asli tetap dipertahankan.
    setTransactions((previous) => [...sample, ...previous.filter((entry) => !entry.sample)])
  }, [])

  const clearSample = useCallback(() => {
    setTransactions((previous) => previous.filter((entry) => !entry.sample))
  }, [])

  const clearAll = useCallback(() => {
    setTransactions([])
    setPockets(createDefaultPockets())
    setSettings(DEFAULT_SETTINGS)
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

  const importBackup = useCallback(
    (backup) => {
      const existingPockets = new Set(pockets.map((pocket) => pocket.id))
      const seenPockets = new Set()
      const freshPockets = []
      for (const pocket of backup.pockets) {
        if (existingPockets.has(pocket.id) || seenPockets.has(pocket.id)) continue
        seenPockets.add(pocket.id)
        freshPockets.push(pocket)
      }

      const existingTransactions = new Set(transactions.map((entry) => entry.id))
      const seenTransactions = new Set()
      const freshTransactions = []
      for (const entry of backup.transactions) {
        if (existingTransactions.has(entry.id) || seenTransactions.has(entry.id)) continue
        seenTransactions.add(entry.id)
        freshTransactions.push(entry)
      }

      setPockets((previous) => [...previous, ...freshPockets])
      setTransactions((previous) => [...previous, ...freshTransactions])
      setSettings(backup.settings)
      return {
        added: freshTransactions.length,
        skipped: backup.transactions.length - freshTransactions.length,
        pocketsAdded: freshPockets.length,
        pocketsSkipped: backup.pockets.length - freshPockets.length,
      }
    },
    [pockets, transactions],
  )

  const summary = useMemo(() => buildSummary(transactions, pockets), [transactions, pockets])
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
    pockets,
    settings,
    sampleCount,
    realCount: transactions.length - sampleCount,
    summary,
    addTransaction,
    addPocket,
    updatePocket,
    removePocket,
    updateCurrency,
    markReminderNotified,
    removeTransaction,
    restoreTransaction,
    importBackup,
    loadSample,
    clearSample,
    clearAll,
  }
}
