const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
}

export function PocketIcon({ name, className = 'h-5 w-5' }) {
  if (name === 'shield') {
    return (
      <svg viewBox="0 0 24 24" className={className} {...base}>
        <path d="M12 3.2 19 6v5.1c0 4.4-2.9 8.2-7 9.7-4.1-1.5-7-5.3-7-9.7V6l7-2.8Z" />
        <path d="m9.2 11.8 2 2 3.6-3.8" />
      </svg>
    )
  }

  if (name === 'plane') {
    return (
      <svg viewBox="0 0 24 24" className={className} {...base}>
        <path d="M21 3 3 10.4l6.1 2.5L11.6 19 21 3Z" />
        <path d="m9.1 12.9 4.4-4.4" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="7" y="2.8" width="10" height="18.4" rx="2.6" />
      <path d="M10.8 5.4h2.4" />
      <path d="M12 18.2h.01" />
    </svg>
  )
}

export function PlusIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function CloseIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

export function CheckIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="m20 6-11 11-5-5" />
    </svg>
  )
}

export function DepositIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M17 7 7 17" />
      <path d="M7 9v8h8" />
    </svg>
  )
}

export function TrashIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M4 7h16" />
      <path d="M9 7V4.8h6V7" />
      <path d="m6.4 7 .8 12.2h9.6L17.6 7" />
      <path d="M10.2 11v4.6M13.8 11v4.6" />
    </svg>
  )
}

export function AlertIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M12 3.6 21 20H3L12 3.6Z" />
      <path d="M12 9.4v4.4M12 17h.01" />
    </svg>
  )
}
