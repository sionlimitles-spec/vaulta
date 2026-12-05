import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CheckIcon, CloseIcon } from './Icon'

export default function Toast({ toast, onDismiss }) {
  const reduceMotion = useReducedMotion()

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-slate-500/30 bg-surface p-3 shadow-neumorphic"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.22 }}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-white">
              <CheckIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <p className="text-sm text-ink">{toast.message}</p>
              {toast.action && (
                <button
                  type="button"
                  onClick={toast.action.onClick}
                  className="mt-1 inline-flex min-h-[44px] items-center rounded-lg px-1 text-sm font-semibold text-accent-strong underline decoration-2 underline-offset-4 hover:text-ink"
                >
                  {toast.action.label}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup notifikasi"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-slate-500/10 hover:text-ink"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
