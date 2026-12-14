import { useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { exportData, validarBackup } from '../lib/storage.js'
import Modal from './Modal.jsx'
import Icon from './Icon.jsx'

const BackupFile = registerPlugin('BackupFile')

export default function BackupModal({ dados, onClose, onImported }) {
  const json = useMemo(() => JSON.stringify(exportData(dados), null, 2), [dados])
  const [texto, setTexto] = useState('') // área de colar para restaurar
  const [status, setStatus] = useState(null)
  const [gravando, setGravando] = useState(false)
  const fileRef = useRef(null)
  const leitor = useRef(null)
  const copiaManual = useRef(null)

  useEffect(() => () => leitor.current?.abort(), [])
  const resumo = `${dados.games.length} jogos · ${dados.wishlist.length} desejos · ${dados.history.length} partidas`

  async function baixar() {
    const dia = new Date().toISOString().slice(0, 10)
    const filename = `roleta-tabuleiro-backup-${dia}.json`
    if (Capacitor.getPlatform() === 'android') {
      setGravando(true)
      try {
        const { saved } = await BackupFile.save({ filename, contents: json })
        if (saved) setStatus({ ok: true, msg: 'Arquivo de backup salvo.' })
      } catch {
        setStatus({ ok: false, msg: 'Não foi possível salvar o arquivo. Você ainda pode copiar o backup.' })
      } finally {
        setGravando(false)
      }
      return
    }
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
    setStatus({ ok: true, msg: 'Arquivo de backup gerado.' })
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(json)
      setStatus({ ok: true, msg: 'Backup copiado! Cole num bloco de notas, e-mail ou Drive.' })
    } catch {
      if (copiaManual.current) copiaManual.current.open = true
      setStatus({ ok: false, msg: 'Não foi possível copiar — selecione o texto manualmente.' })
    }
  }

  function aoEscolherArquivo(e) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    leitor.current?.abort()
    const reader = new FileReader()
    leitor.current = reader
    reader.onload = () => restaurar(String(reader.result))
    reader.onerror = () => setStatus({ ok: false, msg: 'Não foi possível ler o arquivo.' })
    reader.readAsText(file)
  }

  function restaurar(conteudo) {
    let dadosBackup
    try {
      dadosBackup = validarBackup(JSON.parse(conteudo.replace(/^\uFEFF/, '')))
    } catch (err) {
      setStatus({ ok: false, msg: err instanceof SyntaxError ? 'O arquivo não contém um JSON válido.' : err.message })
      return
    }
    if (!confirm('Substituir seus jogos, desejos, favoritos e histórico pelo conteúdo do backup?')) return
    try {
      onImported(dadosBackup)
      setTexto('')
      setStatus({ ok: true, msg: 'Backup restaurado.' })
    } catch {
      setStatus({ ok: false, msg: 'O aparelho não conseguiu gravar o backup. Seus dados atuais foram preservados.' })
    }
  }

  return (
    <Modal wide title="Backup e restauração" icon="archive" onClose={onClose}>
      <div className="modal-body backup-body">
        <section className="backup-panel">
          <h3>Exportar backup</h3>
          <p>{resumo}</p>
          <div className="action-row">
            <button className="btn btn-primary" disabled={gravando} onClick={baixar}><Icon name="download" /> Salvar arquivo</button>
            <button className="btn btn-outline" onClick={copiar}><Icon name="content_copy" /> Copiar backup</button>
          </div>
          <details ref={copiaManual}>
            <summary>Ver texto do backup</summary>
            <textarea readOnly value={json} aria-label="Backup para copiar" className="backup-text" onFocus={(e) => e.target.select()} />
          </details>
        </section>
        <section className="backup-panel">
          <h3>Restaurar backup</h3>
          <p>A restauração substitui os jogos, desejos, favoritos e partidas atuais.</p>
          <button className="btn btn-outline" onClick={() => fileRef.current?.click()}><Icon name="upload" /> Escolher arquivo</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={aoEscolherArquivo} />
          <details>
            <summary>Colar texto do backup</summary>
            <textarea value={texto} aria-label="Conteúdo do backup para restaurar"
              onChange={(e) => setTexto(e.target.value)} placeholder="Cole aqui o conteúdo do backup" className="backup-text" />
            <button className="btn btn-primary btn-sm" disabled={!texto.trim()} onClick={() => restaurar(texto)}>
              Restaurar do texto colado
            </button>
          </details>
        </section>
        {status && (
          <p role="status" className={status.ok ? 'busca-ok' : 'busca-erro'}>
            {status.msg}
          </p>
        )}
      </div>
    </Modal>
  )
}
