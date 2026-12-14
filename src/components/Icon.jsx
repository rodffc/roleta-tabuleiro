import { imgSrc } from '../lib/helpers.js'

export default function Icon({ name, filled = false, className = '' }) {
  return <span aria-hidden="true" className={['symbol', filled && 'symbol-filled', className].filter(Boolean).join(' ')}>{name}</span>
}

export function AppMark({ className }) {
  return <img src={imgSrc('simbolo-roleta.png')} className={className} alt="" draggable={false} />
}
