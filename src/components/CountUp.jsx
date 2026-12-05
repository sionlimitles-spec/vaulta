import { useEffect, useRef, useState } from 'react'
import { animate, useReducedMotion } from 'framer-motion'
import { formatRupiah } from '../lib/format'

export default function CountUp({ value, className = '' }) {
  const reduceMotion = useReducedMotion()
  const current = useRef(reduceMotion ? value : 0)
  const [display, setDisplay] = useState(current.current)

  useEffect(() => {
    if (reduceMotion) {
      current.current = value
      setDisplay(value)
      return undefined
    }

    const controls = animate(current.current, value, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        current.current = latest
        setDisplay(Math.round(latest))
      },
    })

    return () => controls.stop()
  }, [value, reduceMotion])

  return (
    <span className={className}>
      <span data-countup-visible aria-hidden="true">
        {formatRupiah(display)}
      </span>
      <span data-countup-final className="sr-only">
        {formatRupiah(value)}
      </span>
    </span>
  )
}
