import { motion, useReducedMotion } from 'framer-motion'
import { formatMoney } from '../lib/format'
import { EditIcon, PocketIcon, PlusIcon } from './Icon'
import ProgressRing from './ProgressRing'

export default function PocketCard({ pocket, currency, onAdd, onEdit, className = '' }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.article
      className={`card min-w-0 p-4 sm:p-5 ${className}`}
      whileHover={reduceMotion ? undefined : { y: -3 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
    >
      <div className="flex items-start gap-3">
        {pocket.photo ? (
          <img
            src={pocket.photo}
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-xl border border-slate-500/30 object-cover"
          />
        ) : (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-500/30 bg-surface text-accent shadow-neumorphic-inset-sm">
            <PocketIcon name={pocket.icon} />
          </span>
        )}
        <div className="min-w-0 flex-1 pt-0.5">
          <h3 className="truncate font-display text-sm font-semibold">{pocket.name}</h3>
          <p className="line-clamp-2 text-xs text-muted">{pocket.note || 'Kantong tabungan pribadi.'}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <motion.button
            type="button"
            className="icon-button"
            onClick={() => onEdit(pocket)}
            aria-label={`Ubah kantong ${pocket.name}`}
            title={`Ubah kantong ${pocket.name}`}
            whileHover={reduceMotion ? undefined : { scale: 1.05 }}
            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
          >
            <EditIcon className="h-4 w-4" />
          </motion.button>
          <motion.button
            type="button"
            className="icon-button"
            onClick={() => onAdd(pocket.id)}
            aria-label={`Tambah setoran ke ${pocket.name}`}
            title={`Tambah setoran ke ${pocket.name}`}
            whileHover={reduceMotion ? undefined : { scale: 1.05 }}
            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
          >
            <PlusIcon className="h-5 w-5" />
          </motion.button>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <ProgressRing percent={pocket.percent} size={88} stroke={7} />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-muted">Saldo</p>
          <p className="font-display text-lg font-semibold leading-tight tabular-nums">
            {formatMoney(pocket.balance, currency)}
          </p>
          <p className="mt-1 text-xs text-muted">Target {formatMoney(pocket.target, currency)}</p>
          <p className="mt-1 text-xs text-muted">
            Estimasi{' '}
            <span className={pocket.estimate.kind === 'done' ? 'font-semibold text-accent-strong' : 'font-medium text-ink'}>
              {pocket.estimate.label}
            </span>
          </p>
        </div>
      </div>
    </motion.article>
  )
}
