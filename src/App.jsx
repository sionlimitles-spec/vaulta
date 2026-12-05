import { useCallback, useEffect, useState } from 'react'
import { STORAGE_KEY } from './lib/pockets'
import { formatMoney } from './lib/format'
import { backupFilename, createBackup, downloadText, readBackup } from './lib/backup'
import { dueReminder } from './lib/reminders'
import { useVault } from './hooks/useVault'
import Dashboard from './components/Dashboard'
import TransactionModal from './components/TransactionModal'
import PocketModal from './components/PocketModal'
import Toast from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'

const MAX_BACKUP_BYTES = 2_000_000

function focusActivity() {
  window.requestAnimationFrame(() => {
    document.getElementById('activity-title')?.focus({ preventScroll: true })
  })
}

export default function App() {
  const vault = useVault()
  const [modalOpen, setModalOpen] = useState(false)
  const [presetPocket, setPresetPocket] = useState(null)
  const [pocketEditor, setPocketEditor] = useState({ open: false, pocket: null })
  const [toast, setToast] = useState(null)
  const [dataError, setDataError] = useState(null)

  const pocketNameOf = useCallback(
    (id) => vault.summary.pockets.find((pocket) => pocket.id === id)?.name ?? 'kantong',
    [vault.summary.pockets],
  )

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
  const closePocketEditor = useCallback(() => setPocketEditor((current) => ({ ...current, open: false })), [])
  const openAddPocket = useCallback(() => setPocketEditor({ open: true, pocket: null }), [])
  const openEditPocket = useCallback((pocket) => setPocketEditor({ open: true, pocket }), [])

  const handleAdd = useCallback(
    (payload) => {
      const entry = vault.addTransaction(payload)
      setToast({
        id: entry.id,
        message: `${formatMoney(entry.amount, vault.settings.currency)} masuk ke ${pocketNameOf(payload.pocketId)}.`,
      })
    },
    [vault.addTransaction, vault.settings.currency, pocketNameOf],
  )

  const handleSavePocket = useCallback(
    async (payload, id) => {
      const saved = id ? vault.updatePocket(id, payload) : vault.addPocket(payload)
      if (!saved) {
        setToast({ id: `kantong-gagal-${Date.now()}`, message: 'Pengaturan kantong tidak bisa disimpan.' })
        return
      }

      let notificationNote = ''
      if (saved.reminder.frequency !== 'off' && 'Notification' in window) {
        try {
          const permission =
            Notification.permission === 'default'
              ? await Notification.requestPermission()
              : Notification.permission
          if (permission !== 'granted') notificationNote = ' Izin notifikasi browser belum diberikan.'
        } catch {
          notificationNote = ' Notifikasi browser tidak tersedia.'
        }
      }

      if (!dueReminder(saved)) {
        setToast({
          id: `kantong-${saved.id}-${Date.now()}`,
          message: `${id ? 'Perubahan kantong disimpan.' : `${saved.name} ditambahkan.`}${notificationNote}`,
        })
      }
    },
    [vault.addPocket, vault.updatePocket],
  )

  const handleDeletePocket = useCallback(
    (id) => {
      const removed = vault.removePocket(id)
      setToast({
        id: `hapus-kantong-${id}`,
        message: removed
          ? 'Kantong kosong dihapus.'
          : 'Kantong tidak bisa dihapus. Sisakan minimal satu kantong dan hapus setorannya terlebih dahulu.',
      })
    },
    [vault.removePocket],
  )

  const handleCurrencyChange = useCallback(
    (currency) => {
      vault.updateCurrency(currency)
      setToast({ id: `mata-uang-${currency}`, message: `Mata uang diubah ke ${currency}. Nilai setoran tidak dikonversi.` })
    },
    [vault.updateCurrency],
  )

  const handleDelete = useCallback(
    (entry) => {
      const removed = vault.removeTransaction(entry.id)
      if (!removed) return

      setToast({
        id: `hapus-${entry.id}`,
        message: `${formatMoney(entry.amount, vault.settings.currency)} dihapus dari ${pocketNameOf(entry.pocketId)}.`,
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
    [vault.removeTransaction, vault.restoreTransaction, vault.settings.currency, pocketNameOf],
  )

  const handleExport = useCallback(() => {
    downloadText(
      createBackup({
        transactions: vault.transactions,
        pockets: vault.pockets,
        settings: vault.settings,
      }),
      backupFilename(),
    )
    setToast({ id: `ekspor-${Date.now()}`, message: 'Cadangan JSON diunduh.' })
  }, [vault.transactions, vault.pockets, vault.settings])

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
      const { added, skipped, pocketsAdded } = vault.importBackup(result)
      let message
      if (added > 0) {
        message = `${added} setoran diimpor${pocketsAdded > 0 ? `, ${pocketsAdded} kantong baru` : ''}${skipped > 0 ? `, ${skipped} duplikat dilewati` : ''}.`
      } else if (pocketsAdded > 0) {
        message = `${pocketsAdded} kantong baru diimpor. ${skipped} setoran sudah ada.`
      } else {
        message = `Tidak ada setoran baru. ${skipped} entri sudah ada.`
      }
      setToast({ id: `impor-${Date.now()}`, message })
    },
    [vault.importBackup],
  )

  const handleClearAll = useCallback(() => {
    vault.clearAll()
    setToast(null)
    setDataError(null)
  }, [vault.clearAll])

  useEffect(() => {
    if (vault.status !== 'ready') return undefined

    const checkReminders = () => {
      for (const pocket of vault.pockets) {
        const due = dueReminder(pocket)
        if (!due) continue

        vault.markReminderNotified(pocket.id, due.at)
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification('Pengingat Vaulta', { body: due.message })
          } catch {
            // Toast dalam aplikasi tetap menjadi cadangan jika notifikasi browser gagal.
          }
        }
        setToast({
          id: `pengingat-${pocket.id}-${due.at}`,
          message: due.message,
          action: { label: 'Catat setoran', onClick: () => openModal(pocket.id) },
        })
      }
    }

    checkReminders()
    const interval = window.setInterval(checkReminders, 30_000)
    return () => window.clearInterval(interval)
  }, [vault.status, vault.pockets, vault.markReminderNotified, openModal])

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
        settings={vault.settings}
        dataError={dataError}
        onAdd={openModal}
        onAddPocket={openAddPocket}
        onEditPocket={openEditPocket}
        onCurrencyChange={handleCurrencyChange}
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
        pockets={vault.pockets}
        currency={vault.settings.currency}
        onClose={closeModal}
        onSubmit={handleAdd}
      />
      <PocketModal
        open={pocketEditor.open}
        pocket={pocketEditor.pocket}
        currency={vault.settings.currency}
        isLastPocket={vault.pockets.length <= 1}
        onClose={closePocketEditor}
        onSave={handleSavePocket}
        onDelete={handleDeletePocket}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </ErrorBoundary>
  )
}
