import { useId, useLayoutEffect, useRef } from 'react'

export default function Modal({ title, wide = false, onClose, children }) {
  const titleId = useId()
  const ref = useRef(null)
  const backdropPress = useRef(false)

  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={wide ? 'modal modal-wide' : 'modal'}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onPointerDown={(e) => { backdropPress.current = e.target === e.currentTarget }}
      onClick={(e) => { if (backdropPress.current && e.target === e.currentTarget) onClose() }}
    >
      <div className="modal-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="x" aria-label="Fechar" onClick={onClose}>×</button>
      </div>
      {children}
    </dialog>
  )
}
