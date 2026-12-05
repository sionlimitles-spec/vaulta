import { useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { formatDay, formatRupiah } from '../lib/format'
import { AlertIcon, DepositIcon, PlusIcon, TrashIcon } from './Icon'
import CountUp from './CountUp'
import PocketCard from './PocketCard'

const todayLabel = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

function LoadingShell() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pt-6 sm:px-6 sm:pt-8">
      <div role="status" aria-live="polite">
        <p className="sr-only">Memuat data tabungan</p>
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-32 rounded-lg bg-slate-300/70" />
          <div className="h-48 rounded-card bg-slate-300/50" />
          <div className="h-40 rounded-card bg-slate-300/40" />
          <div className="h-40 rounded-card bg-slate-300/30" />
        </div>
      </div>
    </main>
  )
}

function BootError({ message, onReset }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="card p-6 text-center" role="alert">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-danger/30 bg-danger/5 text-danger">
          <AlertIcon />
        </span>
        <h1 className="mt-4 font-display text-xl font-semibold">Data tabungan tidak bisa dibuka</h1>
        <p className="mt-2 text-sm text-muted">{message}</p>
        <p className="mt-2 text-sm text-muted">
          Kamu bisa mencoba memuat ulang, atau menghapus data yang rusak lalu mulai dari nol.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-accent-strong/60 bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-strong"
        >
          Muat ulang halaman
        </button>
        <button
          type="button"
          onClick={onReset}
          className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-slate-500/40 px-5 text-sm font-semibold text-danger shadow-neumorphic-sm"
        >
          Hapus data rusak dan mulai ulang
        </button>
      </div>
    </main>
  )
}

function EmptyState({ onAdd, onLoadSample }) {
  return (
    <div className="card mt-3 p-6 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-slate-500/30 bg-surface text-accent shadow-neumorphic-inset">
        <DepositIcon className="h-6 w-6" />
      </span>
      <h3 className="mt-4 font-display text-base font-semibold">Belum ada setoran</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
        Mulai dari nominal kecil. Progres dan estimasi waktu muncul setelah setoran pertama
        tercatat.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={() => onAdd()}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-accent-strong/60 bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-strong"
        >
          <PlusIcon className="h-4 w-4" />
          Tambah setoran
        </button>
        <button
          type="button"
          onClick={onLoadSample}
          className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-slate-500/40 bg-surface px-5 text-sm font-semibold text-ink shadow-neumorphic-sm"
        >
          Muat data contoh
        </button>
      </div>
      <p className="mt-3 text-xs text-muted">
        Data contoh hanya untuk mencoba tampilan dan bisa dihapus kapan saja.
      </p>
    </div>
  )
}

export default function Dashboard({
  status,
  bootError,
  storageError,
  transactions,
  sampleCount,
  realCount,
  summary,
  dataError,
  onAdd,
  onDelete,
  onLoadSample,
  onClearSample,
  onClearAll,
  onExport,
  onImport,
  onResetStorage,
}) {
  const reduceMotion = useReducedMotion()
  const [showAll, setShowAll] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const fileInputRef = useRef(null)

  const pocketNames = useMemo(
    () => new Map(summary.pockets.map((pocket) => [pocket.id, pocket.name])),
    [summary.pockets],
  )

  const handleImportFile = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onImport(file)
  }

  if (status === 'error') {
    return <BootError message={bootError ?? 'Data tersimpan tidak bisa dibaca.'} onReset={onResetStorage} />
  }

  if (status === 'loading') return <LoadingShell />

  const visibleTransactions = showAll ? transactions : transactions.slice(0, 5)
  const hasMore = transactions.length > 5

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight">Vaulta</h1>
          <p className="mt-0.5 text-xs text-muted">Tabungan pribadi, tersimpan di perangkat ini.</p>
        </div>
        <p className="mt-1 hidden text-xs text-muted sm:block">{todayLabel.format(new Date())}</p>
      </header>

      <section aria-labelledby="total-title" className="card mt-5 p-5 sm:p-7">
        <h2 id="total-title" className="text-sm font-medium text-muted">
          Total tabungan
        </h2>
        <p className="mt-1 font-display text-[clamp(2.1rem,9vw,3.1rem)] font-semibold leading-none tabular-nums">
          <CountUp value={summary.total} />
        </p>

        <div
          className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-300/80"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={summary.totalPercent}
          aria-label="Progres total terhadap target gabungan"
        >
          <motion.div
            className="h-full rounded-full bg-accent"
            style={{ width: `${summary.totalPercent}%`, transformOrigin: 'left center' }}
            initial={{ scaleX: reduceMotion ? 1 : 0 }}
            animate={{ scaleX: 1 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 1, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs">
          <p className="font-medium text-ink">{summary.totalPercent}% dari target gabungan</p>
          <p className="text-muted">Target {formatRupiah(summary.totalTarget)}</p>
        </div>
      </section>

      {sampleCount > 0 && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-accent/30 bg-accent/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink">
            {realCount > 0
              ? 'Data contoh masih tercampur dengan setoranmu. Hapus data contoh agar total hanya berisi tabunganmu.'
              : 'Data contoh aktif. Angka di halaman ini hanya ilustrasi, bukan tabunganmu.'}
          </p>
          <button
            type="button"
            onClick={onClearSample}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-accent/40 bg-surface px-4 text-sm font-semibold text-accent-strong"
          >
            Hapus data contoh
          </button>
        </div>
      )}

      {storageError && (
        <p className="mt-4 rounded-2xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="status">
          {storageError}
        </p>
      )}

      <section aria-labelledby="pockets-title" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id="pockets-title" className="font-display text-lg font-semibold">
            Kantong
          </h2>
          <p className="text-xs text-muted">Target dan estimasi per kantong</p>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {summary.pockets.map((pocket, index) => (
            <PocketCard
              key={pocket.id}
              pocket={pocket}
              onAdd={onAdd}
              className={index === 2 ? 'sm:col-span-2 lg:col-span-1' : ''}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="activity-title" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id="activity-title" tabIndex={-1} className="font-display text-lg font-semibold">
            Setoran terakhir
          </h2>
          {transactions.length > 0 && (
            <p className="text-xs text-muted">{transactions.length} setoran tercatat</p>
          )}
        </div>

        {transactions.length === 0 ? (
          <EmptyState onAdd={onAdd} onLoadSample={onLoadSample} />
        ) : (
          <>
            <ul className="mt-3 divide-y divide-slate-500/15 overflow-hidden rounded-card border border-slate-500/30 bg-surface shadow-neumorphic-sm">
              {visibleTransactions.map((entry) => (
                <li key={entry.id} className="flex items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-500/25 bg-surface text-accent-strong shadow-neumorphic-inset-sm">
                    <DepositIcon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <span className="truncate">{entry.note || 'Setoran'}</span>
                      {entry.sample && realCount > 0 && (
                        <span className="shrink-0 rounded-full border border-slate-500/40 px-2 py-0.5 text-[10px] font-medium text-muted">
                          contoh
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {pocketNames.get(entry.pocketId) ?? 'Kantong'} · {formatDay(entry.at)}
                    </p>
                  </div>
                  <p className="shrink-0 whitespace-nowrap font-display text-xs font-semibold tabular-nums text-accent-strong sm:text-sm">
                    + {formatRupiah(entry.amount)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onDelete(entry)}
                    aria-label={`Hapus setoran ${formatRupiah(entry.amount)} dari ${pocketNames.get(entry.pocketId) ?? 'kantong'}`}
                    title="Hapus setoran"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                  >
                    <TrashIcon />
                  </button>
                </li>
              ))}
            </ul>

            {hasMore && (
              <button
                type="button"
                onClick={() => setShowAll((value) => !value)}
                className="mt-3 inline-flex min-h-[44px] items-center rounded-xl px-2 text-sm font-semibold text-accent-strong underline-offset-4 hover:underline"
              >
                {showAll ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${transactions.length})`}
              </button>
            )}
          </>
        )}
      </section>

      <footer className="mt-10 border-t border-slate-500/20 pt-4">
        <p className="text-xs text-muted">
          Data disimpan hanya di perangkat ini. Tidak ada akun dan tidak ada server.
        </p>

        <div className="mt-4">
          <h2 className="text-sm font-semibold">Cadangkan data</h2>
          <p className="mt-0.5 text-xs text-muted">
            Ekspor ke berkas JSON, atau impor cadangan dari perangkat lain.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExport}
              disabled={transactions.length === 0}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-500/40 bg-surface px-4 text-xs font-semibold text-ink shadow-neumorphic-sm transition-colors hover:text-accent-strong disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              Ekspor data
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-500/40 bg-surface px-4 text-xs font-semibold text-ink shadow-neumorphic-sm transition-colors hover:text-accent-strong"
            >
              Impor data
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>
          {dataError && (
            <p role="alert" className="mt-2 text-xs text-danger">
              {dataError}
            </p>
          )}
        </div>

        {transactions.length > 0 &&
          (confirmClear ? (
            <div className="mt-3 rounded-2xl border border-danger/30 bg-danger/5 p-3">
              <p className="text-xs text-ink">
                Hapus semua setoran? Tindakan ini tidak bisa dibatalkan.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll()
                    setConfirmClear(false)
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-danger px-4 text-xs font-semibold text-white"
                >
                  Ya, hapus
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-500/40 px-4 text-xs font-semibold text-ink"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-danger underline-offset-4 hover:underline"
            >
              <TrashIcon />
              Hapus semua data
            </button>
          ))}
      </footer>

      <motion.button
        type="button"
        onClick={() => onAdd()}
        aria-haspopup="dialog"
        className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 z-40 inline-flex h-14 w-14 items-center justify-center gap-2 rounded-2xl border border-accent-strong/60 bg-accent p-0 text-sm font-semibold text-white shadow-lg sm:bottom-8 sm:right-8 sm:h-auto sm:w-auto sm:min-h-[56px] sm:px-5"
        whileHover={reduceMotion ? undefined : { scale: 1.05 }}
        whileTap={reduceMotion ? undefined : { scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      >
        <PlusIcon className="h-5 w-5" />
        <span className="sr-only sm:not-sr-only">Tambah setoran</span>
      </motion.button>
    </main>
  )
}
