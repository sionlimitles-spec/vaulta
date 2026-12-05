import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CURRENCY_SYMBOLS, formatMoney, formatNumber, parseDigits } from '../lib/format'
import { CheckIcon, CloseIcon, PocketIcon } from './Icon'

const MIN_AMOUNT = 1_000
const MAX_AMOUNT = 1_000_000_000_000

function focusableWithin(root) {
  if (!root) return []
  return Array.from(
    root.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.offsetParent !== null)
}

export default function TransactionModal({ open, presetPocket, pockets, currency, onClose, onSubmit }) {
  const reduceMotion = useReducedMotion()
  const dialogRef = useRef(null)
  const amountRef = useRef(null)
  const summaryRef = useRef(null)
  const openerRef = useRef(null)

  const [amountDigits, setAmountDigits] = useState('')
  const [note, setNote] = useState('')
  const [pocketId, setPocketId] = useState(presetPocket ?? pockets[0]?.id ?? '')
  const [errors, setErrors] = useState({})

  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    if (!open) return undefined

    openerRef.current = document.activeElement
    setAmountDigits('')
    setNote('')
    setPocketId(presetPocket ?? pockets[0]?.id ?? '')
    setErrors({})

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => amountRef.current?.focus(), 80)

    return () => {
      window.clearTimeout(focusTimer)
      document.body.style.overflow = previousOverflow
    }
  }, [open, presetPocket])

  useEffect(() => {
    if (Object.keys(errors).length > 0) summaryRef.current?.focus()
  }, [errors])

  const close = () => {
    const opener = openerRef.current
    onClose()
    if (opener && typeof opener.focus === 'function') {
      window.requestAnimationFrame(() => opener.focus())
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      close()
      return
    }
    if (event.key !== 'Tab') return

    const nodes = focusableWithin(dialogRef.current)
    if (nodes.length === 0) return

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

  const handleAmountChange = (event) => {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 12)
    setAmountDigits(digits)
    if (errors.amount) {
      setErrors((previous) => {
        const next = { ...previous }
        delete next.amount
        return next
      })
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const amount = parseDigits(amountDigits)
    const nextErrors = {}

    if (amount === 0) nextErrors.amount = 'Jumlah setoran belum diisi.'
    else if (amount < MIN_AMOUNT) nextErrors.amount = `Minimal ${formatMoney(MIN_AMOUNT, currency)} per setoran.`
    else if (amount > MAX_AMOUNT) nextErrors.amount = 'Jumlah melebihi batas yang wajar.'

    if (!pockets.some((pocket) => pocket.id === pocketId)) {
      nextErrors.pocket = 'Pilih kantong tujuan.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    onSubmit({ amount, note, pocketId })
    close()
  }

  const errorList = Object.values(errors).filter(Boolean)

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
          <div
            className="absolute inset-0 bg-ink/45"
            onClick={close}
            aria-hidden="true"
          />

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
            transition={
              reduceMotion
                ? { duration: 0.15 }
                : { type: 'spring', stiffness: 340, damping: 34, mass: 0.9 }
            }
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id={titleId} className="font-display text-xl font-semibold">
                  Tambah setoran
                </h2>
                <p id={descriptionId} className="mt-1 text-sm text-muted">
                  Catat setoran ke salah satu kantong. Saldo langsung diperbarui.
                </p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={close}
                aria-label="Tutup formulir setoran"
              >
                <CloseIcon />
              </button>
            </div>

            {errorList.length > 0 && (
              <div
                ref={summaryRef}
                tabIndex={-1}
                role="alert"
                className="mt-4 rounded-2xl border border-danger/40 bg-danger/5 p-3"
              >
                <p className="text-sm font-semibold text-danger">Periksa isian berikut</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-danger">
                  {errorList.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              </div>
            )}

            <form className="mt-5" onSubmit={handleSubmit} noValidate>
              <label htmlFor="tx-amount" className="text-sm font-medium">
                Jumlah setoran
              </label>
              <div className="relative mt-1.5">
                <span
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium text-muted"
                  aria-hidden="true"
                >
                  {CURRENCY_SYMBOLS[currency] ?? currency}
                </span>
                <input
                  id="tx-amount"
                  ref={amountRef}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  className="field pl-12 font-display text-xl tabular-nums"
                  placeholder="0"
                  value={amountDigits ? formatNumber(Number(amountDigits)) : ''}
                  onChange={handleAmountChange}
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
                  data-invalid={Boolean(errors.amount)}
                />
              </div>
              {errors.amount && (
                <p id="tx-amount-error" className="mt-1.5 text-sm text-danger">
                  {errors.amount}
                </p>
              )}

              <label htmlFor="tx-note" className="mt-4 block text-sm font-medium">
                Keterangan <span className="font-normal text-muted">(opsional)</span>
              </label>
              <input
                id="tx-note"
                type="text"
                maxLength={60}
                autoComplete="off"
                className="field mt-1.5"
                placeholder="Misalnya: sisihan gaji"
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />

              <fieldset className="mt-4">
                <legend className="text-sm font-medium">Kantong tujuan</legend>
                <div className="mt-2 grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-1">
                  {pockets.map((pocket) => {
                    const selected = pocket.id === pocketId
                    return (
                      <label
                        key={pocket.id}
                        className={`pocket-option relative flex min-h-[48px] items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-sm ${
                          selected
                            ? 'border-accent bg-accent/5 font-semibold text-accent-strong'
                            : 'border-slate-500/40 bg-surface text-ink shadow-neumorphic-sm'
                        }`}
                      >
                        <input
                          type="radio"
                          name="pocket"
                          value={pocket.id}
                          checked={selected}
                          onChange={() => setPocketId(pocket.id)}
                          className="sr-only"
                        />
                        <PocketIcon name={pocket.icon} className="h-4 w-4 shrink-0" />
                        <span className="min-w-0 truncate">{pocket.name}</span>
                        <span className="ml-auto shrink-0 text-xs font-normal text-muted">
                          {formatMoney(pocket.target, currency)}
                        </span>
                        {selected && <CheckIcon className="h-4 w-4 shrink-0" />}
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              <motion.button
                type="submit"
                className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-accent-strong/60 bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-strong"
                whileHover={reduceMotion ? undefined : { scale: 1.01 }}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
              >
                Simpan setoran
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )

  if (typeof document === 'undefined') return dialog
  return createPortal(dialog, document.body)
}
