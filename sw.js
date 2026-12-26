// Sabor & Brasa — cache do essencial para internet fraca (demonstrativo).
//
// Como funciona:
// - Na primeira visita com conexão, guarda cópia da página, do estilo,
//   do script e das fotos do cardápio neste aparelho.
// - HTML, CSS e JS: busca primeiro na rede (com limite de espera de
//   3,5s). Se a rede estiver lenta ou fora do ar, mostra a cópia salva
//   e atualiza a cópia quando a rede responder. Assim a página abre
//   rápido com internet fraca, mas nunca fica presa numa versão velha:
//   havendo conexão, a versão nova entra no mesmo carregamento (ou no
//   seguinte, se a rede demorou além do limite).
// - Fotos: mostra a cópia salva na hora e atualiza em segundo plano.
// - Só guarda arquivos desta própria página (mesma origem) e só
//   respostas boas (200). Fontes externas e o WhatsApp seguem
//   dependendo de conexão, como sempre.
//
// Ao publicar uma versão nova da página, aumente o número da versão
// abaixo (v1 -> v2 -> ...): as cópias antigas são apagadas sozinhas
// na ativação.
const VERSAO_CACHE = "v2";
const CACHE = `sabor-brasa-demo-${VERSAO_CACHE}`;
const PREFIXO_CACHE = "sabor-brasa-demo-";
const ESPERA_MAXIMA_REDE_MS = 3500;

const ESSENCIAIS = [
  "./",
  "./index.html",
  "./estilo.css",
  "./script.js",
  "./seguranca.css",
  "./seguranca.js",
  "./imagens/hero-picanha.webp",
  "./imagens/burger.webp",
  "./imagens/risoto.webp",
  "./imagens/sobremesa.webp"
];

self.addEventListener("install", (evento) => {
  evento.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Um a um, sem derrubar a instalação se algum arquivo falhar.
    await Promise.allSettled(ESSENCIAIS.map((url) => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes
      .filter((nome) => nome.startsWith(PREFIXO_CACHE) && nome !== CACHE)
      .map((nome) => caches.delete(nome)));
    await self.clients.claim();
  })());
});

function podeGuardar(resposta) {
  return resposta && resposta.status === 200 && resposta.type === "basic";
}

async function guardar(request, resposta) {
  if (!podeGuardar(resposta)) return;
  try {
    const cache = await caches.open(CACHE);
    await cache.put(request, resposta.clone());
  } catch { /* aparelho sem espaço/sem permissão: segue sem guardar */ }
}

/* Rede primeiro, com limite de espera; cópia salva como reserva.
   A resposta da rede, quando chega, atualiza a cópia para a
   próxima visita — versão velha não fica para sempre. */
async function redePrimeiro(evento) {
  const request = evento.request;
  const buscaRede = fetch(request).then(async (resposta) => {
    await guardar(request, resposta);
    return resposta;
  });
  const limite = new Promise((resolve) => setTimeout(() => resolve(null), ESPERA_MAXIMA_REDE_MS));
  try {
    const resposta = await Promise.race([buscaRede, limite]);
    if (resposta) return resposta;
  } catch { /* rede fora do ar: cai para a cópia salva abaixo */ }
  const salva = await caches.match(request, { ignoreSearch: true })
    || (request.mode === "navigate" ? await caches.match("./index.html") : null);
  if (salva) {
    // Deixa a busca terminar em segundo plano para atualizar a cópia.
    evento.waitUntil(buscaRede.catch(() => null));
    return salva;
  }
  return buscaRede; // sem cópia: espera a rede (ou o erro dela)
}

/* Cópia salva primeiro (fotos), atualizando em segundo plano. */
async function cachePrimeiro(evento) {
  const request = evento.request;
  const salva = await caches.match(request, { ignoreSearch: true });
  const buscaRede = fetch(request).then(async (resposta) => {
    await guardar(request, resposta);
    return resposta;
  });
  if (salva) {
    evento.waitUntil(buscaRede.catch(() => null));
    return salva;
  }
  return buscaRede;
}

self.addEventListener("fetch", (evento) => {
  const request = evento.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // fontes/WhatsApp: rede normal

  const ehFoto = /\.(webp|png|jpg|jpeg|gif|svg|ico)$/i.test(url.pathname);
  evento.respondWith(ehFoto ? cachePrimeiro(evento) : redePrimeiro(evento));
});
