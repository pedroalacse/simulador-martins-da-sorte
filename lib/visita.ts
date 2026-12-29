// Avisa o servidor que alguém está no site. Código aleatório, sem dado pessoal.
const CHAVE = 'visita_id';
const INTERVALO = 60_000;

const novoId = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');

export function contarVisita() {
  let id = '';
  let nova = true;
  try {
    id = localStorage.getItem(CHAVE) || '';
    if (!/^[a-z0-9]{24}$/.test(id)) { id = novoId(); localStorage.setItem(CHAVE, id); }
    // recarregar a página na mesma aba não conta como outra visita
    nova = !sessionStorage.getItem(CHAVE);
    sessionStorage.setItem(CHAVE, '1');
  } catch { id = id || novoId(); }

  const avisar = (primeira: boolean) => {
    fetch('/api/visita', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // navegador controlado por programa se declara em navigator.webdriver
      body: JSON.stringify({ id, nova: primeira, robo: navigator.webdriver === true }),
      keepalive: true,
    }).catch(() => { /* contar visita nunca pode atrapalhar o site */ });
  };
  avisar(nova);
  setInterval(() => { if (document.visibilityState === 'visible') avisar(false); }, INTERVALO);
}
