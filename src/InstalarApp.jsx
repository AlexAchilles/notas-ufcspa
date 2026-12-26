import { useEffect, useState } from 'react';

// Guarda o evento mesmo que ele dispare antes de o botão aparecer na tela
let convite = null;
const ouvintes = new Set();
const avisar = (evento) => {
  convite = evento;
  ouvintes.forEach((atualizar) => atualizar(evento));
};

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  avisar(e);
});
window.addEventListener('appinstalled', () => avisar(null));

// true quando o app foi aberto pelo ícone instalado
const estaInstalado = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

const ehIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1); // iPad

const estilo = {
  display: 'block',
  margin: '0 auto 16px',
  padding: '14px 32px',
  background: '#1b5078',
  color: '#fff',
  fontSize: '1rem',
  fontWeight: 700,
  borderRadius: 999,
  boxShadow: '0 4px 0 #12354f, 0 6px 12px rgba(0,0,0,0.25)',
};

export default function InstalarApp() {
  const [ajuda, setAjuda] = useState(false);
  const [evento, setEvento] = useState(convite);

  useEffect(() => {
    ouvintes.add(setEvento);
    setEvento(convite);
    return () => ouvintes.delete(setEvento);
  }, []);

  const ios = ehIOS();
  if (estaInstalado() || (!evento && !ios)) return null;

  async function instalar() {
    // O iOS não permite instalar por código: mostramos o passo a passo
    if (!evento) return setAjuda(!ajuda);
    evento.prompt();
    await evento.userChoice;
    avisar(null); // cada convite só pode ser usado uma vez
  }

  return (
    <>
      <button type="button" onClick={instalar} style={estilo}>
        ⬇ Clique aqui para instalar app no seu aparelho  ⬇ 
      </button>
      {ajuda && (
        <div className="card">
          <strong>No iPhone ou iPad, pelo Safari:</strong>
          <ol>
            <li>Toque em Compartilhar (ou em ••• e depois Compartilhar).</li>
            <li>Escolha “Adicionar à Tela de Início”.</li>
            <li>Deixe “Abrir como App da Web” ligado, se aparecer.</li>
            <li>Toque em “Adicionar”.</li>
          </ol>
        </div>
      )}
    </>
  );
}
