import Icon from './Icon.jsx'

export default function Filters({ filtros, setFiltros, categorias, onReset }) {
  const toggleCat = (cat) => {
    setFiltros((f) => ({
      ...f,
      categorias: f.categorias.includes(cat)
        ? f.categorias.filter((c) => c !== cat)
        : [...f.categorias, cat],
    }))
  }
  const set = (patch) => setFiltros((f) => ({ ...f, ...patch }))
  const numero = (campo) => (e) => {
    const { value, valueAsNumber, validity } = e.target
    if (validity.valid) set({ [campo]: value ? valueAsNumber : null })
  }

  return (
    <div className="filters">
      <div className="filters-grid">
        <div className="filter-group filter-categories">
          <h4>Categoria / Estilo</h4>
          <div className="chips">
            {categorias.map((c) => (
              <button
                key={c}
                className={'chip' + (filtros.categorias.includes(c) ? ' active' : '')}
                aria-pressed={filtros.categorias.includes(c)}
                onClick={() => toggleCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <h4>Tipo</h4>
          <div className="chips">
            {['Todos', 'Base', 'Expansão'].map((t) => (
              <button
                key={t}
                className={'chip' + (filtros.tipo === t ? ' active' : '')}
                aria-pressed={filtros.tipo === t}
                onClick={() => set({ tipo: t })}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <h4><label htmlFor="filtro-jogadores">Nº de jogadores</label></h4>
          <input id="filtro-jogadores" type="number" min="1" max="99" placeholder="Qualquer"
            value={filtros.jogadores ?? ''} onChange={numero('jogadores')} />
        </div>

        <div className="filter-group">
          <h4><label htmlFor="filtro-tempo">Duração máxima (min)</label></h4>
          <input id="filtro-tempo" type="number" min="1" placeholder="Qualquer"
            value={filtros.tempoMax ?? ''} onChange={numero('tempoMax')} />
        </div>

        <div className="filter-group">
          <h4><label htmlFor="filtro-idade">Idade do jogador mais novo</label></h4>
          <input id="filtro-idade" type="number" min="0" max="130" placeholder="Qualquer"
            value={filtros.idadeMax ?? ''} onChange={numero('idadeMax')} />
        </div>

        <div className="filter-group">
          <h4>Partidas jogadas</h4>
          <div className="chips">
            {[
              ['qualquer', 'Qualquer'],
              ['nunca', 'Nunca jogados'],
              ['1', '1+'],
              ['3', '3+'],
              ['5', '5+'],
            ].map(([v, label]) => (
              <button
                key={v}
                className={'chip' + (filtros.partidas === v ? ' active' : '')}
                aria-pressed={filtros.partidas === v}
                onClick={() => set({ partidas: v })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <h4>Coleção</h4>
          <div className="chips">
            <button
              className={'chip' + (filtros.soFavoritos ? ' active' : '')}
              aria-pressed={filtros.soFavoritos}
              onClick={() => set({ soFavoritos: !filtros.soFavoritos })}
            >
              <Icon name="star" filled={filtros.soFavoritos} /> Só favoritos
            </button>
          </div>
        </div>
      </div>

      <div className="filters-footer">
        <button className="btn btn-outline btn-sm" onClick={onReset}>
          Limpar filtros
        </button>
      </div>
    </div>
  )
}
