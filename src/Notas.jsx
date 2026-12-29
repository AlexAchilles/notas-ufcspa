import { useEffect, useState } from 'react';
import './notas.css';
import InstalarApp from './InstalarApp.jsx';
import Menu from './Menu.jsx';
const CHAVE = 'ufcspa-notas-v2';

// Regras do Manual do Estudante da UFCSPA
const MEDIA_DIRETA = 7;
const MEDIA_MIN_EXAME = 4;
const NOTA_MIN_EXAME = 4;
const MEDIA_POS_EXAME = 6;

const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const numero = (v) => {
  const t = String(v).trim().replace(',', '.');
  return t === '' ? null : Number(t);
};
const notaValida = (n) => n !== null && n >= 0 && n <= 10;
const pesoValido = (n) => n !== null && n > 0 && Number.isFinite(n);
const fmt = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
// Médias não são arredondadas; a nota necessária é sempre arredondada para cima
const truncar = (n) => Math.floor(n * 100 + 1e-7) / 100;
const paraCima = (n) => Math.ceil(n * 100 - 1e-7) / 100;

function analisar(avaliacoes) {
  let soma = 0, lancado = 0, pontos = 0;
  for (const a of avaliacoes) {
    const peso = numero(a.peso), nota = numero(a.nota);
    if (nota !== null && !notaValida(nota)) return { tipo: 'alerta', texto: 'Há uma nota inválida. Use valores de 0 a 10.' };
    if (peso === null && nota === null) continue;
    if (!pesoValido(peso)) return { tipo: 'alerta', texto: 'Informe um peso em % maior que zero para cada nota.' };
    soma += peso;
    if (nota !== null) { lancado += peso; pontos += nota * peso; }
  }
  if (soma > 100.05) return { tipo: 'alerta', texto: `Os pesos somam ${fmt(soma)}%. O total deve ser 100%.` };

  // 99,99% (três provas de 33,33%) conta como 100%
  const total = Math.abs(soma - 100) <= 0.05 ? soma : 100;
  const restante = total - lancado < 0.05 ? 0 : total - lancado;

  if (restante > 0) {
    const precisa = (meta) => paraCima(Math.max(0, (meta * total - pontos) / restante));
    const passar = precisa(MEDIA_DIRETA);
    const exame = precisa(MEDIA_MIN_EXAME);
    if (passar === 0) return { tipo: 'ok', texto: 'Você já garantiu média 7, mesmo tirando zero no que falta.' };
    if (passar <= 10)
      return {
        tipo: 'neutro',
        texto: `Tire em média ${fmt(passar)} nos ${fmt(restante)}% que faltam para fechar 7.`,
        extra: exame > 0 ? `Para ao menos ir a exame: média ${fmt(exame)}.` : 'O exame já está garantido.',
      };
    if (exame <= 10)
      return {
        tipo: 'alerta',
        texto: 'Não é mais possível passar direto, mas dá para ir a exame.',
        extra: `Tire em média ${fmt(exame)} no que falta para ter direito ao exame.`,
      };
    return { tipo: 'erro', texto: 'Com essas notas, não é possível alcançar a média 4 para o exame.' };
  }

  const media = truncar(pontos / total);
  if (media >= MEDIA_DIRETA) return { tipo: 'ok', texto: `Aprovado com média ${fmt(media)}.` };
  if (media < MEDIA_MIN_EXAME) return { tipo: 'erro', texto: `Média ${fmt(media)}: abaixo do mínimo para exame.` };
  const noExame = paraCima(Math.max(NOTA_MIN_EXAME, (MEDIA_POS_EXAME * 10 - media * 6) / 4));
  return { tipo: 'alerta', texto: `Média ${fmt(media)}: você precisa de ${fmt(noExame)} no exame.` };
}

const formatoValido = (d) =>
  Array.isArray(d) &&
  d.every((m) => m && typeof m.nome === 'string' && Array.isArray(m.avaliacoes) &&
    m.avaliacoes.every((a) => a && [a.nome, a.peso, a.nota].every((v) => typeof v === 'string')));

// Converte os pesos relativos da versão anterior em porcentagem
function emPorcentagem(materia) {
  const pesos = materia.avaliacoes.map((a) => numero(a.peso) || 0);
  const soma = pesos.reduce((t, p) => t + p, 0);
  if (!soma) return materia;
  return {
    ...materia,
    avaliacoes: materia.avaliacoes.map((a, i) => ({ ...a, peso: String(Math.round((pesos[i] / soma) * 10000) / 100) })),
  };
}

function carregar() {
  try {
    const salvo = localStorage.getItem(CHAVE);
    const antigo = salvo === null ? localStorage.getItem('ufcspa-notas-v1') : null;
    const texto = salvo ?? antigo;
    if (texto === null) return { dados: [], erro: false };
    const dados = JSON.parse(texto);
    if (formatoValido(dados)) return { dados: antigo ? dados.map(emPorcentagem) : dados, erro: false };
  } catch { /* tratado abaixo */ }
  return { dados: [], erro: true };
}

const novaAvaliacao = (n, peso = '') => ({ id: novoId(), nome: `Avaliação ${n}`, peso, nota: '' });
const nota2 = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function resumir(avaliacoes) {
  let soma = 0, pontos = 0;
  for (const a of avaliacoes) {
    const peso = numero(a.peso), nota = numero(a.nota);
    if (pesoValido(peso) && notaValida(nota)) { soma += peso; pontos += nota * peso; }
  }
  const completo = soma >= 99.95 && soma <= 100.05;
  // Nota em branco conta como zero
  const media = truncar(pontos / (completo ? soma : 100));
  let selo = ['Matriculado', 'azul'];
  if (completo) {
    if (media >= MEDIA_DIRETA) selo = ['Aprovado', 'verde'];
    else if (media >= MEDIA_MIN_EXAME) selo = ['Em exame', 'laranja'];
    else selo = ['Reprovado', 'vermelho'];
  }
  return { soma, media, completo, selo };
}

function Card({ materia: m, mudar, excluir }) {
  const [aberto, setAberto] = useState(true);
  const [editando, setEditando] = useState(!m.avaliacoes.some((a) => a.nota));
  const { soma, media, completo, selo } = resumir(m.avaliacoes);
  const r = analisar(m.avaliacoes);
  const mudarCampo = (campo, valor) => mudar((x) => ({ ...x, [campo]: valor }));
  const mudarAval = (id, campo, valor) =>
    mudar((x) => ({ ...x, avaliacoes: x.avaliacoes.map((a) => (a.id === id ? { ...a, [campo]: valor } : a)) }));

  return (
    <article className="card">
      <span className="rotulo">Disciplina</span>
      <h2>{m.nome}</h2>
      <p className="info">Faltas lançadas: {m.faltas || 0}</p>
      <p className="info">Semestre: {m.semestre || '2026/2'}</p>
      <div className="card-topo">
        <span className={`selo selo--${selo[1]}`}>{selo[0]}</span>
        <button type="button" className="seta" aria-expanded={aberto} aria-label={`Detalhes de ${m.nome}`} onClick={() => setAberto(!aberto)}>
          <span className={aberto ? 'chevron chevron--aberto' : 'chevron'} />
        </button>
      </div>

      {aberto && (
        <>
          <div className="media">
            <span>Média</span>
            <span>{nota2(media)}</span>
          </div>
          <p className="info">Peso já lançado: {fmt(soma)}%</p>

          {editando ? (
            <div className="edicao">
              <div className="campos">
                <label>Faltas
                  <input inputMode="numeric" value={m.faltas || ''} onChange={(e) => mudarCampo('faltas', e.target.value)} />
                </label>
                <label>Semestre
                  <input value={m.semestre ?? '2026/2'} onChange={(e) => mudarCampo('semestre', e.target.value)} />
                </label>
              </div>
              <div className="linha rotulos" aria-hidden="true"><span>Avaliação</span><span>Nota</span><span>Peso %</span></div>
              {m.avaliacoes.map((a) => (
                <div key={a.id} className="linha">
                  {['nome', 'nota', 'peso'].map((campo) => (
                    <input key={campo} value={a[campo]} inputMode={campo === 'nome' ? 'text' : 'decimal'}
                      aria-label={`${campo} de ${a.nome}`} onChange={(e) => mudarAval(a.id, campo, e.target.value)} />
                  ))}
                  <button type="button" className="link" aria-label={`Remover ${a.nome}`}
                    onClick={() => mudar((x) => ({ ...x, avaliacoes: x.avaliacoes.filter((y) => y.id !== a.id) }))}>×</button>
                </div>
              ))}
              <button type="button" className="link" onClick={() => mudar((x) => ({
                ...x, avaliacoes: [...x.avaliacoes, novaAvaliacao(x.avaliacoes.length + 1)],
              }))}>+ Adicionar avaliação</button>
            </div>
          ) : (
            <ol className="tempo">
              {m.avaliacoes.map((a, i) => (
                <li key={a.id}>
                  Aval. {i + 1} - <b>{notaValida(numero(a.nota)) ? nota2(numero(a.nota)) : '-'}</b> - Peso: ({a.peso || 0}%)
                  <span>{a.nome}</span>
                </li>
              ))}
            </ol>
          )}

          <div className={`aviso aviso--${r.tipo}`} aria-live="polite">
            <strong>{r.texto}</strong>
            {r.extra && <p>{r.extra}</p>}
          </div>
          <div className="acoes">
            <button type="button" className="link" onClick={() => setEditando(!editando)}>{editando ? 'Concluir' : 'Editar notas'}</button>
            <button type="button" className="link link--perigo" onClick={excluir}>Excluir</button>
          </div>
        </>
      )}
    </article>
  );
}

export default function Notas() {
  const [inicial] = useState(carregar);
  const [materias, setMaterias] = useState(inicial.dados);
  const [nome, setNome] = useState('');
  const [aviso, setAviso] = useState(inicial.erro ? 'Não foi possível ler as notas salvas.' : '');

  useEffect(() => {
    // Não sobrescreve dados que não puderam ser lidos
    if (inicial.erro && materias === inicial.dados) return;
    try {
      localStorage.setItem(CHAVE, JSON.stringify(materias));
    } catch {
      setAviso('O navegador não permitiu salvar.');
    }
  }, [materias, inicial]);

  const mudarMateria = (id, fn) => setMaterias((l) => l.map((m) => (m.id === id ? fn(m) : m)));

  function adicionarMateria(e) {
    e.preventDefault();
    if (!nome.trim()) return;
    setMaterias((l) => [...l, { id: novoId(), nome: nome.trim(), avaliacoes: [novaAvaliacao(1, '50'), novaAvaliacao(2, '50')] }]);
    setNome('');
  }

  return (
    <div className="app">
      <title>Verificador de Notas - UFCSPA</title>
      <header className="barra">
        <Menu materias={materias} setMaterias={setMaterias} />
        <strong>UFCSPA</strong>
        <h1>Verificador de Notas</h1>
      </header>
      <main>
         <InstalarApp />  
        {aviso && <p role="alert" className="aviso aviso--erro">{aviso}</p>}
        <form className="card nova" onSubmit={adicionarMateria}>
          <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome da disciplina" aria-label="Nome da disciplina" />
          <button type="submit">Adicionar</button>
        </form>
        {materias.map((m) => (
          <Card key={m.id} materia={m} mudar={(fn) => mudarMateria(m.id, fn)}
            excluir={() => window.confirm(`Excluir ${m.nome}?`) && setMaterias((l) => l.filter((x) => x.id !== m.id))} />
        ))}
      </main>
      <footer className="rodape-app">
        <small>Toma da infobio - Alexandre Achilles</small>
      </footer>
    </div>
  );
}