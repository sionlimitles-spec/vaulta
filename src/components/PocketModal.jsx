import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CURRENCY_SYMBOLS, formatNumber, parseDigits } from '../lib/format'
import { fileToPocketPhoto } from '../lib/image'
import { CloseIcon, PocketIcon, TrashIcon } from './Icon'

function focusableWithin(root) {
  if (!root) return []
  return Array.from(
    root.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.offsetParent !== null)
}

const initialReminder = {
  frequency: 'off',
  time: '09:00',
  weekday: 1,
  monthday: 1,
  lastNotifiedAt: null,
}

export default function PocketModal({ open, pocket, currency, isLastPocket, onClose, onSave, onDelete }) {
  const reduceMotion = useReducedMotion()
  const dialogRef = useRef(null)
  const nameRef = useRef(null)
  const photoInputRef = useRef(null)
  const openerRef = useRef(null)
  const [name, setName] = useState('')
  const [targetDigits, setTargetDigits] = useState('')
  const [note, setNote] = useState('')
  const [photo, setPhoto] = useState(null)
  const [reminder, setReminder] = useState(initialReminder)
  const [errors, setErrors] = useState({})
  const [photoBusy, setPhotoBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    if (!open) return undefined

    openerRef.current = document.activeElement
    setName(pocket?.name ?? '')
    setTargetDigits(pocket ? String(pocket.target) : '')
    setNote(pocket?.note ?? '')
    setPhoto(pocket?.photo ?? null)
    setReminder(pocket?.reminder ?? initialReminder)
    setErrors({})
    setConfirmDelete(false)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => nameRef.current?.focus(), 80)
    return () => {
      window.clearTimeout(focusTimer)
      document.body.style.overflow = previousOverflow
    }
  }, [open, pocket])

  const close = () => {
    const opener = openerRef.current
    onClose()
    if (opener && typeof opener.focus === 'function') {
      window.requestAnimationFrame(() => opener.focus())
    }
  }

  useEffect(() => {
    if (!open) return undefined
    const handleDocumentEscape = (event) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', handleDocumentEscape)
    return () => document.removeEventListener('keydown', handleDocumentEscape)
  }, [open])

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      close()
      return
    }
    if (event.key !== 'Tab') return

    const nodes = focusableWithin(dialogRef.current)
    if (!nodes.length) return
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const handlePhoto = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setPhotoBusy(true)
    setErrors((previous) => ({ ...previous, photo: null }))
    try {
      setPhoto(await fileToPocketPhoto(file))
    } catch (error) {
      setErrors((previous) => ({ ...previous, photo: error.message }))
    } finally {
      setPhotoBusy(false)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const target = parseDigits(targetDigits)
    const nextErrors = {}
    if (!name.trim()) nextErrors.name = 'Nama kantong belum diisi.'
    if (target < 1_000) nextErrors.target = 'Target minimal 1.000.'
    if (target > 1_000_000_000_000) nextErrors.target = 'Target melebihi batas yang wajar.'
    if (reminder.frequency !== 'off' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time)) {
      nextErrors.reminder = 'Isi jam pengingat dengan benar.'
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }

    const scheduleChanged =
      !pocket ||
      ['frequency', 'time', 'weekday', 'monthday'].some(
        (key) => pocket.reminder?.[key] !== reminder[key],
      )
    onSave(
      {
        name: name.trim(),
        target,
        note: note.trim(),
        photo,
        icon: pocket?.icon ?? 'piggy',
        reminder: {
          ...reminder,
          lastNotifiedAt: scheduleChanged ? null : pocket.reminder?.lastNotifiedAt ?? null,
        },
      },
      pocket?.id ?? null,
    )
    close()
  }

  const dialog = (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="absolute inset-0 bg-ink/45" onClick={close} aria-hidden="true" />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onKeyDown={handleKeyDown}
            className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-card border border-slate-500/30 bg-surface px-5 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-5 shadow-neumorphic sm:max-w-lg sm:rounded-card sm:p-6"
            initial={reduceMotion ? { opacity: 0 } : { y: '100%', opacity: 0 }}
            animate={reduceMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { y: '100%', opacity: 0 }}
            transition={reduceMotion ? { duration: 0.15 } : { type: 'spring', stiffness: 340, damping: 34, mass: 0.9 }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id={titleId} className="font-display text-xl font-semibold">
                  {pocket ? 'Ubah kantong' : 'Tambah kantong'}
                </h2>
                <p id={descriptionId} className="mt-1 text-sm text-muted">
                  Atur target, foto, dan pengingat menabung.
                </p>
              </div>
              <button type="button" className="icon-button" onClick={close} aria-label="Tutup pengaturan kantong">
                <CloseIcon />
              </button>
            </div>

            <form className="mt-5" onSubmit={handleSubmit} noValidate>
              <label htmlFor="pocket-name" className="text-sm font-medium">Nama kantong</label>
              <input
                id="pocket-name"
                ref={nameRef}
                type="text"
                maxLength={40}
                className="field mt-1.5"
                placeholder="Misalnya: Kamera baru"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'pocket-name-error' : undefined}
              />
              {errors.name && <p id="pocket-name-error" className="mt-1.5 text-sm text-danger">{errors.name}</p>}

              <label htmlFor="pocket-target" className="mt-4 block text-sm font-medium">Target tabungan</label>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium text-muted" aria-hidden="true">
                  {CURRENCY_SYMBOLS[currency] ?? currency}
                </span>
                <input
                  id="pocket-target"
                  type="text"
                  inputMode="numeric"
                  className="field pl-12 font-display text-xl tabular-nums"
                  placeholder="0"
                  value={targetDigits ? formatNumber(Number(targetDigits)) : ''}
                  onChange={(event) => setTargetDigits(event.target.value.replace(/\D/g, '').slice(0, 12))}
                  aria-invalid={Boolean(errors.target)}
                  aria-describedby={errors.target ? 'pocket-target-error' : undefined}
                />
              </div>
              {errors.target && <p id="pocket-target-error" className="mt-1.5 text-sm text-danger">{errors.target}</p>}

              <label htmlFor="pocket-note" className="mt-4 block text-sm font-medium">
                Catatan <span className="font-normal text-muted">(opsional)</span>
              </label>
              <input
                id="pocket-note"
                type="text"
                maxLength={80}
                className="field mt-1.5"
                placeholder="Misalnya: untuk dokumentasi keluarga"
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />

              <div className="mt-5 rounded-2xl border border-slate-500/30 p-3">
                <p className="text-sm font-medium">Foto kantong</p>
                <div className="mt-2 flex items-center gap-3">
                  {photo ? (
                    <img src={photo} alt="Pratinjau foto kantong" width={72} height={72} className="h-[72px] w-[72px] shrink-0 rounded-2xl border border-slate-500/30 object-cover" />
                  ) : (
                    <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-2xl border border-slate-500/30 text-accent shadow-neumorphic-inset-sm">
                      <PocketIcon name={pocket?.icon ?? 'piggy'} className="h-8 w-8" />
                    </span>
                  )}
                  <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={photoBusy}
                      className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-500/40 bg-surface px-3 text-xs font-semibold shadow-neumorphic-sm disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {photoBusy ? 'Memproses foto' : photo ? 'Ganti foto' : 'Pilih foto'}
                    </button>
                    {photo && (
                      <button type="button" onClick={() => setPhoto(null)} className="inline-flex min-h-[44px] items-center rounded-xl px-3 text-xs font-semibold text-danger">
                        Hapus foto
                      </button>
                    )}
                    <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhoto} />
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted">JPG, PNG, atau WebP, maksimal 5 MB. Foto dikecilkan sebelum disimpan.</p>
                {errors.photo && <p role="alert" className="mt-1.5 text-sm text-danger">{errors.photo}</p>}
              </div>

              <fieldset className="mt-5">
                <legend className="text-sm font-medium">Pengingat menabung</legend>
                <label htmlFor="reminder-frequency" className="sr-only">Frekuensi pengingat</label>
                <select
                  id="reminder-frequency"
                  className="field mt-2"
                  value={reminder.frequency}
                  onChange={(event) => setReminder((previous) => ({ ...previous, frequency: event.target.value }))}
                >
                  <option value="off">Tidak aktif</option>
                  <option value="weekly">Setiap minggu</option>
                  <option value="monthly">Setiap bulan</option>
                </select>

                {reminder.frequency !== 'off' && (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {reminder.frequency === 'weekly' ? (
                      <div>
                        <label htmlFor="reminder-weekday" className="text-xs font-medium">Hari</label>
                        <select
                          id="reminder-weekday"
                          className="field mt-1"
                          value={reminder.weekday}
                          onChange={(event) => setReminder((previous) => ({ ...previous, weekday: Number(event.target.value) }))}
                        >
                          {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map((day, index) => (
                            <option key={day} value={index + 1}>{day}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label htmlFor="reminder-monthday" className="text-xs font-medium">Tanggal</label>
                        <input
                          id="reminder-monthday"
                          type="number"
                          min={1}
                          max={31}
                          className="field mt-1"
                          value={reminder.monthday}
                          onChange={(event) => setReminder((previous) => ({ ...previous, monthday: Number(event.target.value) }))}
                        />
                      </div>
                    )}
                    <div>
                      <label htmlFor="reminder-time" className="text-xs font-medium">Jam</label>
                      <input
                        id="reminder-time"
                        type="time"
                        className="field mt-1"
                        value={reminder.time}
                        onChange={(event) => setReminder((previous) => ({ ...previous, time: event.target.value }))}
                      />
                    </div>
                  </div>
                )}
                <p className="mt-2 text-xs text-muted">
                  Pengingat berjalan saat Vaulta terbuka. Browser tidak menjadwalkan alarm setelah aplikasi ditutup.
                </p>
                {errors.reminder && <p role="alert" className="mt-1.5 text-sm text-danger">{errors.reminder}</p>}
              </fieldset>

              <motion.button
                type="submit"
                className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl border border-accent-strong/60 bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-strong"
                whileHover={reduceMotion ? undefined : { scale: 1.01 }}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
              >
                {pocket ? 'Simpan perubahan' : 'Tambah kantong'}
              </motion.button>
            </form>

            {pocket && (
              <div className="mt-5 border-t border-slate-500/20 pt-4">
                {pocket.deposits > 0 ? (
                  <p className="text-xs text-muted">Kantong yang masih memiliki setoran tidak bisa dihapus. Hapus setorannya terlebih dahulu.</p>
                ) : isLastPocket ? (
                  <p className="text-xs text-muted">Kantong terakhir tidak bisa dihapus. Tambah kantong lain terlebih dahulu.</p>
                ) : confirmDelete ? (
                  <div className="rounded-2xl border border-danger/30 bg-danger/5 p-3">
                    <p className="text-sm text-ink">Hapus kantong kosong ini?</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" onClick={() => { onDelete(pocket.id); close() }} className="inline-flex min-h-[44px] items-center rounded-xl bg-danger px-4 text-xs font-semibold text-white">
                        Ya, hapus kantong
                      </button>
                      <button type="button" onClick={() => setConfirmDelete(false)} className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-500/40 px-4 text-xs font-semibold">
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-xs font-semibold text-danger">
                    <TrashIcon />
                    Hapus kantong
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )

  if (typeof document === 'undefined') return dialog
  return createPortal(dialog, document.body)
}
