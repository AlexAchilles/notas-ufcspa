import { useEffect, useState } from 'react';
import './menu.css';

const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const texto = (v) => typeof v === 'string';
const opcional = (v) => v === undefined || texto(v);
const chave = (nome) => nome.trim().toLowerCase();

const formatoValido = (dados) =>
  Array.isArray(dados) && dados.length > 0 &&
  dados.every((m) => m && texto(m.nome) && opcional(m.faltas) && opcional(m.semestre) &&
    Array.isArray(m.avaliacoes) &&
    m.avaliacoes.every((a) => a && texto(a.nome) && texto(a.peso) && texto(a.nota)));

const Icone = ({ d }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function Menu({ materias, setMaterias }) {
  const [aberto, setAberto] = useState(false);
  const [pendente, setPendente] = useState(null);
  const [aviso, setAviso] = useState('');

  const fechar = () => {
    setAberto(false);
    setPendente(null);
    setAviso('');
  };

  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && fechar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  function exportar() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(materias, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `notas-${new Date().toLocaleDateString('pt-BR').replaceAll('/', '-')}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function escolher(e) {
    const arquivo = e.target.files[0];
    e.target.value = '';
    if (!arquivo) return;
    setAviso('');
    try {
      const dados = JSON.parse(await arquivo.text());
      if (!formatoValido(dados)) throw new Error();
      setPendente(dados);
    } catch {
      setPendente(null);
      setAviso('Esse arquivo não é um backup de notas válido.');
    }
  }

  const existe = (nome) => materias.some((m) => chave(m.nome) === chave(nome));

  // Disciplinas com o mesmo nome são substituídas; as demais são mantidas
  function confirmar() {
    const nomes = new Set(pendente.map((m) => chave(m.nome)));
    const novas = pendente.map((m) => ({
      ...m,
      id: novoId(),
      avaliacoes: m.avaliacoes.map((a) => ({ ...a, id: novoId() })),
    }));
    setMaterias((atuais) => [...novas, ...atuais.filter((m) => !nomes.has(chave(m.nome)))]);
    setPendente(null);
    setAviso('Notas importadas!');
  }

  return (
    <>
      <button type="button" className="menu-botao" aria-label="Abrir menu" aria-expanded={aberto} onClick={() => setAberto(true)}>
        ☰
      </button>

      {aberto && (
        <div className="menu-fundo" onClick={fechar}>
          <nav className="menu" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="menu-fechar" aria-label="Fechar menu" onClick={fechar}>×</button>
            <p className="menu-titulo">Minhas notas</p>

            <button type="button" className="menu-item" onClick={exportar} disabled={!materias.length}>
              <Icone d="M12 15V3M7 8l5-5 5 5M4 15v6h16v-6" />
              Exportar notas
            </button>
            <label className="menu-item">
              <Icone d="M12 3v12M7 10l5 5 5-5M4 15v6h16v-6" />
              Importar notas
              <input type="file" accept=".json,application/json" onChange={escolher} />
            </label>

            {pendente && (
              <div className="menu-previa">
                <p>Serão importadas:</p>
                <ul>
                  {pendente.map((m, i) => (
                    <li key={i}>{m.nome}{existe(m.nome) && <small> (substitui)</small>}</li>
                  ))}
                </ul>
                <button type="button" className="menu-item" onClick={confirmar}>
                  <Icone d="M4 12l5 5L20 6" />
                  Confirmar
                </button>
                <button type="button" className="menu-cancelar" onClick={() => setPendente(null)}>Cancelar</button>
              </div>
            )}
            {aviso && <p role="status">{aviso}</p>}
          </nav>
        </div>
      )}
    </>
  );
}