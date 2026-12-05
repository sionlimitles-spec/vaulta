import { useCallback, useEffect, useState } from 'react'
import { POCKETS, STORAGE_KEY } from './lib/pockets'
import { formatRupiah } from './lib/format'
import { backupFilename, createBackup, downloadText, readBackup } from './lib/backup'
import { useVault } from './hooks/useVault'
import Dashboard from './components/Dashboard'
import TransactionModal from './components/TransactionModal'
import Toast from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'

const MAX_BACKUP_BYTES = 2_000_000

const pocketNameOf = (id) => POCKETS.find((pocket) => pocket.id === id)?.name ?? 'kantong'

function focusActivity() {
  window.requestAnimationFrame(() => {
    document.getElementById('activity-title')?.focus({ preventScroll: true })
  })
}

export default function App() {
  const vault = useVault()
  const [modalOpen, setModalOpen] = useState(false)
  const [presetPocket, setPresetPocket] = useState(null)
  const [toast, setToast] = useState(null)
  const [dataError, setDataError] = useState(null)

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), toast.action ? 8000 : 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const openModal = useCallback((pocketId = null) => {
    setPresetPocket(pocketId)
    setModalOpen(true)
  }, [])

  const closeModal = useCallback(() => setModalOpen(false), [])

  const handleAdd = useCallback(
    (payload) => {
      const entry = vault.addTransaction(payload)
      setToast({
        id: entry.id,
        message: `${formatRupiah(entry.amount)} masuk ke ${pocketNameOf(payload.pocketId)}.`,
      })
    },
    [vault.addTransaction],
  )

  const handleDelete = useCallback(
    (entry) => {
      const removed = vault.removeTransaction(entry.id)
      if (!removed) return

      setToast({
        id: `hapus-${entry.id}`,
        message: `${formatRupiah(entry.amount)} dihapus dari ${pocketNameOf(entry.pocketId)}.`,
        action: {
          label: 'Urungkan',
          onClick: () => {
            vault.restoreTransaction(removed)
            setToast({ id: `urung-${entry.id}`, message: 'Setoran dikembalikan.' })
            focusActivity()
          },
        },
      })
      focusActivity()
    },
    [vault.removeTransaction, vault.restoreTransaction],
  )

  const handleExport = useCallback(() => {
    downloadText(createBackup(vault.transactions), backupFilename())
    setToast({ id: `ekspor-${Date.now()}`, message: 'Cadangan JSON diunduh.' })
  }, [vault.transactions])

  const handleImport = useCallback(
    async (file) => {
      if (file.size > MAX_BACKUP_BYTES) {
        setDataError('Berkas terlalu besar. Maksimal 2 MB.')
        return
      }

      let raw
      try {
        raw = await file.text()
      } catch {
        setDataError('Berkas tidak bisa dibaca.')
        return
      }

      const result = readBackup(raw)
      if (!result.ok) {
        setDataError(result.reason)
        return
      }

      setDataError(null)
      const { added, skipped } = vault.importTransactions(result.transactions)
      setToast({
        id: `impor-${Date.now()}`,
        message:
          added > 0
            ? `${added} setoran diimpor${skipped > 0 ? `, ${skipped} duplikat dilewati` : ''}.`
            : `Tidak ada setoran baru. ${skipped} entri sudah ada.`,
      })
    },
    [vault.importTransactions],
  )

  const handleClearAll = useCallback(() => {
    vault.clearAll()
    setToast(null)
    setDataError(null)
  }, [vault.clearAll])

  const resetStorage = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } finally {
      window.location.reload()
    }
  }, [])

  return (
    <ErrorBoundary>
      <Dashboard
        status={vault.status}
        bootError={vault.bootError}
        storageError={vault.storageError}
        transactions={vault.transactions}
        sampleCount={vault.sampleCount}
        realCount={vault.realCount}
        summary={vault.summary}
        dataError={dataError}
        onAdd={openModal}
        onDelete={handleDelete}
        onLoadSample={vault.loadSample}
        onClearSample={vault.clearSample}
        onClearAll={handleClearAll}
        onExport={handleExport}
        onImport={handleImport}
        onResetStorage={resetStorage}
      />
      <TransactionModal
        open={modalOpen}
        presetPocket={presetPocket}
        onClose={closeModal}
        onSubmit={handleAdd}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </ErrorBoundary>
  )
}
