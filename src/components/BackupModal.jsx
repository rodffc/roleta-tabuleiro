import { useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { exportData, validarBackup } from '../lib/storage.js'
import Modal from './Modal.jsx'

const BackupFile = registerPlugin('BackupFile')

export default function BackupModal({ dados, onClose, onImported }) {
  const json = useMemo(() => JSON.stringify(exportData(dados), null, 2), [dados])
  const [texto, setTexto] = useState('') // área de colar para restaurar
  const [status, setStatus] = useState(null)
  const [gravando, setGravando] = useState(false)
  const fileRef = useRef(null)
  const leitor = useRef(null)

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
    <Modal wide title="Backup e restauração" onClose={onClose}>
      <div className="modal-body">
        <p style={{ marginTop: 0, color: 'var(--text-soft)', fontSize: '0.88rem' }}>
          Guarde o backup fora do app para recuperar seus dados ao trocar de aparelho ou reinstalar.
        </p>

        <h4 className="detail-section">Exportar — {resumo}</h4>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
          <button className="btn btn-green btn-sm" disabled={gravando} onClick={baixar}>Salvar arquivo</button>
          <button className="btn btn-outline btn-sm" onClick={copiar}>📋 Copiar backup</button>
        </div>
        <textarea readOnly value={json} aria-label="Backup para copiar" className="backup-text" onFocus={(e) => e.target.select()} />

        <h4 className="detail-section">Restaurar</h4>
        <p style={{ margin: '0 0 8px', color: 'var(--text-soft)', fontSize: '0.85rem' }}>
          Escolha um arquivo de backup <b>ou</b> cole o conteúdo abaixo. Isso substitui os dados atuais.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
          <button className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>
            📂 Escolher arquivo…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={aoEscolherArquivo}
          />
        </div>
        <textarea
          value={texto}
          aria-label="Conteúdo do backup para restaurar"
          onChange={(e) => setTexto(e.target.value)}
          placeholder="…ou cole aqui o conteúdo do backup"
          className="backup-text"
        />
        <div style={{ marginTop: 8 }}>
          <button
            className="btn btn-green btn-sm"
            disabled={!texto.trim()}
            onClick={() => restaurar(texto)}
          >
            Restaurar do texto colado
          </button>
        </div>

        {status && (
          <p role="status" className={status.ok ? 'busca-ok' : 'busca-erro'} style={{ marginTop: 12 }}>
            {status.msg}
          </p>
        )}
      </div>
    </Modal>
  )
}
