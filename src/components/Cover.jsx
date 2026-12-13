import { useState } from 'react'
import { imgSrc, inicial } from '../lib/helpers.js'

export default function Cover({ game, lazy = true }) {
  const src = imgSrc(game.imageUrl)
  return <CoverImage key={src} src={src} nome={game.nome} lazy={lazy} />
}

function CoverImage({ src, nome, lazy }) {
  const [falhou, setFalhou] = useState(false)
  if (!src || falhou) return <span className="ph" aria-hidden="true">{inicial(nome)}</span>
  return <img src={src} alt="" loading={lazy ? 'lazy' : undefined} decoding="async" onError={() => setFalhou(true)} />
}
