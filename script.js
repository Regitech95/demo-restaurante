// Sabor & Brasa — cardápio digital demonstrativo
// Troque o número abaixo pelo WhatsApp real do restaurante num projeto de verdade.
const WHATSAPP_DEMONSTRATIVO = "5500000000000";

const CARDAPIO = [
  { id: "picanha", nome: "Picanha na Brasa", categoria: "Pratos principais", preco: 89.9, tempoPreparoMin: 35, selo: "Mais pedido",
    descricao: "Fatias suculentas de picanha, farofa da casa, vinagrete e mandioca cozida.", imagem: "imagens/hero-picanha.webp" },
  { id: "burger", nome: "Burger da Brasa", categoria: "Lanches", preco: 42.9, tempoPreparoMin: 20, selo: "Artesanal",
    descricao: "Blend de 180g, queijo derretido, maionese defumada e fritas crocantes.", imagem: "imagens/burger.webp" },
  { id: "risoto", nome: "Risoto Cremoso", categoria: "Pratos principais", preco: 54.9, tempoPreparoMin: 25, selo: "",
    descricao: "Risoto de parmesão com ervas frescas e toque de limão siciliano.", imagem: "imagens/risoto.webp" },
  { id: "sobremesa", nome: "Chocolate & Morango", categoria: "Sobremesas", preco: 24.9, tempoPreparoMin: 10, selo: "Da casa",
    descricao: "Sobremesa de chocolate com morangos frescos e hortelã.", imagem: "imagens/sobremesa.webp" },
  { id: "frango", nome: "Frango Grelhado da Casa", categoria: "Pratos principais", preco: 46.9, tempoPreparoMin: 25, selo: "",
    descricao: "Peito de frango marinado, arroz soltinho, legumes na manteiga e salada.", imagem: "imagens/risoto.webp" },
  { id: "salada", nome: "Salada da Horta", categoria: "Entradas", preco: 28.9, tempoPreparoMin: 10, selo: "Leve",
    descricao: "Folhas frescas, tomate cereja, queijo coalho grelhado e molho de ervas.", imagem: "imagens/sobremesa.webp" },
  { id: "bolinho", nome: "Bolinho de Costela (6 un.)", categoria: "Entradas", preco: 32.9, tempoPreparoMin: 15, selo: "",
    descricao: "Bolinhos crocantes de costela desfiada com geleia de pimenta suave.", imagem: "imagens/burger.webp" },
  { id: "suco", nome: "Suco Natural 500ml", categoria: "Bebidas", preco: 14.9, tempoPreparoMin: 5, selo: "",
    descricao: "Laranja, maracujá, abacaxi com hortelã ou limão. Feito na hora.", imagem: "imagens/sobremesa.webp" },
  { id: "refri", nome: "Refrigerante Lata", categoria: "Bebidas", preco: 8.9, tempoPreparoMin: 2, selo: "",
    descricao: "Lata 350ml gelada, vários sabores.", imagem: "imagens/burger.webp" },
  { id: "combo", nome: "Combo Família Brasa", categoria: "Combos", preco: 159.9, tempoPreparoMin: 45, selo: "Serve 3-4",
    descricao: "Picanha, frango grelhado, arroz, farofa, vinagrete, fritas e 1L de suco.", imagem: "imagens/hero-picanha.webp" },
  { id: "combo-casal", nome: "Combo Casal", categoria: "Combos", preco: 109.9, tempoPreparoMin: 40, selo: "",
    descricao: "Dois pratos principais à escolha, entrada para compartilhar e sobremesa.", imagem: "imagens/risoto.webp" },
  { id: "pudim", nome: "Pudim de Leite da Vó", categoria: "Sobremesas", preco: 18.9, tempoPreparoMin: 10, selo: "",
    descricao: "Pudim cremoso com calda de caramelo, receita de família.", imagem: "imagens/sobremesa.webp" }
];

const grade = document.getElementById("grade-pratos");
const filtrosEl = document.getElementById("filtros");
const buscaEl = document.getElementById("busca");
const vazioEl = document.getElementById("vazio");
const resultadoEl = document.getElementById("resultado-busca");
const contadorEl = document.getElementById("contador");
const carrinhoEl = document.getElementById("carrinho");
const fundoEl = document.getElementById("fundo-carrinho");
const itensEl = document.getElementById("carrinho-itens");
const carrinhoVazioEl = document.getElementById("carrinho-vazio");
const totalEl = document.getElementById("total");
const enviarEl = document.getElementById("enviar-whatsapp");
const avisoEl = document.getElementById("aviso");

const CHAVE_FAVORITOS = "sabor-brasa-favoritos-demo";
const CHAVE_BUSCA_FILTRO = "sabor-brasa-busca-filtro-demo";
const CHAVE_TEMA = "sabor-brasa-tema-demo";
const CATEGORIA_FAVORITOS = "Favoritos";
const COMBO_DESCONTO = 0.15; // preço fechado do combo montável (demonstrativo)

function lerJsonLocal(chave) {
  try { return JSON.parse(localStorage.getItem(chave) || "null"); } catch { return null; }
}
function salvarJsonLocal(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* sem armazenamento: segue sem salvar */ }
}

/* Favoritos salvos neste navegador (só ids válidos do cardápio). */
const favoritos = new Set(
  (Array.isArray(lerJsonLocal(CHAVE_FAVORITOS)) ? lerJsonLocal(CHAVE_FAVORITOS) : [])
    .filter((id) => CARDAPIO.some((item) => item.id === id))
);

/* Busca/filtro lembrando a última escolha; dado inválido é ignorado. */
const categoriasValidas = ["Todos", CATEGORIA_FAVORITOS, ...new Set(CARDAPIO.map((i) => i.categoria))];
const prefBuscaFiltro = (() => {
  const dados = lerJsonLocal(CHAVE_BUSCA_FILTRO);
  if (!dados || typeof dados !== "object") return { busca: "", categoria: "Todos" };
  return {
    busca: typeof dados.busca === "string" ? dados.busca.slice(0, 80) : "",
    categoria: categoriasValidas.includes(dados.categoria) ? dados.categoria : "Todos"
  };
})();
let categoriaAtiva = prefBuscaFiltro.categoria;
buscaEl.value = prefBuscaFiltro.busca;
function salvarBuscaFiltro() {
  salvarJsonLocal(CHAVE_BUSCA_FILTRO, { busca: buscaEl.value.slice(0, 80), categoria: categoriaAtiva });
}

const pedido = new Map(); // id -> quantidade
/* Itens montados pelo cliente (combos): id -> {nome, preco, tempoPreparoMin, detalhe} */
const itensPersonalizados = new Map();

/* Cupom do dia (demonstrativo): 10% de desconto, código muda por dia da
   semana e fica visível na página. Não é uma promoção real. */
const CUPOM_DESCONTO = 0.10;
const CUPOM_POR_DIA = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"];
const codigoCupomDoDia = () => `BRASA-${CUPOM_POR_DIA[new Date().getDay()]}10`;
let cupomAplicado = "";

/* Horários fictícios exibidos na página, por dia da semana (0=domingo).
   null = fechado. Valores em horas (23.5 = 23h30). */
const HORARIOS_CASA = {
  0: [11, 21], 1: null, 2: [11, 22], 3: [11, 22],
  4: [11, 22], 5: [11, 23.5], 6: [11, 23.5]
};
const NOMES_DIA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const CHAVE_ULTIMO_PEDIDO = "sabor-brasa-ultimo-pedido-demo";

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const normalizar = (texto) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/* Nomes digitados pelo cliente (ex.: pedido para grupo) nunca entram
   crus no HTML da página. */
const escaparHtml = (texto) => String(texto).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const itemPorId = (id) => itensPersonalizados.get(id) || CARDAPIO.find((item) => item.id === id);
const textoTempo = (item) => item && item.tempoPreparoMin
  ? `Preparo estimado: ~${item.tempoPreparoMin} min*` : "";

function montarFiltros() {
  const categorias = ["Todos", ...new Set(CARDAPIO.map((item) => item.categoria)), CATEGORIA_FAVORITOS];
  filtrosEl.innerHTML = categorias.map((categoria) => {
    const rotulo = categoria === CATEGORIA_FAVORITOS
      ? `♥ Favoritos (${favoritos.size})` : categoria;
    return `<button type="button" class="filtro" data-categoria="${categoria}" aria-pressed="${categoria === categoriaAtiva}">${rotulo}</button>`;
  }).join("");
  filtrosEl.querySelectorAll(".filtro").forEach((botao) => {
    botao.addEventListener("click", () => {
      categoriaAtiva = botao.dataset.categoria;
      salvarBuscaFiltro();
      montarFiltros();
      renderizarCardapio();
      // A lista é remontada: devolve o foco ao filtro escolhido (teclado).
      const atual = filtrosEl.querySelector(`[data-categoria="${categoriaAtiva}"]`);
      if (atual) atual.focus();
    });
  });
}

function alternarFavorito(id, botao) {
  const item = itemPorId(id);
  if (favoritos.has(id)) favoritos.delete(id); else favoritos.add(id);
  salvarJsonLocal(CHAVE_FAVORITOS, [...favoritos]);
  const ativo = favoritos.has(id);
  mostrarAviso(ativo
    ? `${item.nome} salvo nos favoritos ♥`
    : `${item.nome} removido dos favoritos`);
  montarFiltros(); // atualiza a contagem do filtro Favoritos
  if (categoriaAtiva === CATEGORIA_FAVORITOS && !ativo) {
    renderizarCardapio(); // o item sai da lista de favoritos
    const filtroFav = filtrosEl.querySelector(`[data-categoria="${CATEGORIA_FAVORITOS}"]`);
    if (filtroFav) filtroFav.focus();
  } else if (botao) {
    botao.setAttribute("aria-pressed", String(ativo));
    botao.setAttribute("aria-label", ativo
      ? `Remover ${item.nome} dos favoritos` : `Favoritar ${item.nome}`);
    botao.textContent = ativo ? "♥" : "♡";
  }
}

function renderizarCardapio() {
  const termo = normalizar(buscaEl.value.trim());
  const visiveis = CARDAPIO.filter((item) => {
    const naCategoria = categoriaAtiva === "Todos"
      || (categoriaAtiva === CATEGORIA_FAVORITOS ? favoritos.has(item.id)
        : item.categoria === categoriaAtiva);
    const naBusca = !termo || normalizar(`${item.nome} ${item.descricao} ${item.categoria}`).includes(termo);
    return naCategoria && naBusca;
  });

  grade.innerHTML = visiveis.map((item) => `
    <article class="prato">
      <img src="${item.imagem}" alt="Foto ilustrativa de ${item.nome}" loading="lazy" decoding="async">
      <div class="prato-corpo">
        <div class="prato-topo">
          <span class="prato-categoria">${item.categoria}</span>
          <button type="button" class="favoritar" data-favoritar="${item.id}"
            aria-pressed="${favoritos.has(item.id)}"
            aria-label="${favoritos.has(item.id) ? `Remover ${item.nome} dos favoritos` : `Favoritar ${item.nome}`}"
            title="${favoritos.has(item.id) ? "Remover dos favoritos" : "Salvar nos favoritos"}">${favoritos.has(item.id) ? "♥" : "♡"}</button>
        </div>
        ${item.selo ? `<span class="selo-prato">${item.selo}</span>` : ""}
        <h3>${item.nome}</h3>
        <p>${item.descricao}</p>
        <p class="tempo-preparo"><span aria-hidden="true">⏱</span> ${textoTempo(item)}</p>
        <div class="prato-rodape">
          <span class="preco">${moeda.format(item.preco)}</span>
          <button type="button" class="adicionar" data-adicionar="${item.id}" aria-label="Adicionar ${item.nome} ao pedido">Adicionar +</button>
        </div>
      </div>
    </article>`).join("");

  vazioEl.hidden = visiveis.length > 0;
  vazioEl.textContent = categoriaAtiva === CATEGORIA_FAVORITOS && favoritos.size === 0
    ? "Você ainda não favoritou nenhum item. Toque no coração de um prato para ele aparecer aqui."
    : "Nenhum item encontrado. Tente outra busca ou categoria.";
  resultadoEl.textContent = visiveis.length === CARDAPIO.length
    ? `${visiveis.length} itens no cardápio`
    : `${visiveis.length} ${visiveis.length === 1 ? "item encontrado" : "itens encontrados"}`;

  grade.querySelectorAll("[data-adicionar]").forEach((botao) => {
    botao.addEventListener("click", () => adicionar(botao.dataset.adicionar));
  });
  grade.querySelectorAll("[data-favoritar]").forEach((botao) => {
    botao.addEventListener("click", () => alternarFavorito(botao.dataset.favoritar, botao));
  });
}

function adicionar(id) {
  pedido.set(id, (pedido.get(id) || 0) + 1);
  atualizarCarrinho();
  mostrarAviso(`${itemPorId(id).nome} adicionado ao pedido 🧺`);
}

function alterarQuantidade(id, delta) {
  const nova = (pedido.get(id) || 0) + delta;
  if (nova <= 0) pedido.delete(id);
  else pedido.set(id, nova);
  atualizarCarrinho();
}

function subtotalPedido() {
  let total = 0;
  pedido.forEach((quantidade, id) => { total += itemPorId(id).preco * quantidade; });
  return total;
}
function descontoPedido() {
  return cupomAplicado ? subtotalPedido() * CUPOM_DESCONTO : 0;
}
function totalPedido() {
  return Math.max(0, subtotalPedido() - descontoPedido());
}

function atualizarCarrinho() {
  const totalItens = [...pedido.values()].reduce((soma, qtd) => soma + qtd, 0);
  contadorEl.textContent = totalItens;

  itensEl.innerHTML = [...pedido.entries()].map(([id, quantidade]) => {
    const item = itemPorId(id);
    return `
      <div class="item-carrinho">
        <div>
          <strong>${escaparHtml(item.nome)}</strong>
          ${item.detalhe ? `<small>${escaparHtml(item.detalhe)}</small>` : ""}
          <small>${moeda.format(item.preco)} cada${item.tempoPreparoMin ? ` • preparo estimado ~${item.tempoPreparoMin} min*` : ""}</small>
          <div class="quantidade">
            <button type="button" data-diminuir="${id}" aria-label="Diminuir quantidade de ${escaparHtml(item.nome)}">−</button>
            <span aria-label="Quantidade de ${escaparHtml(item.nome)}: ${quantidade}">${quantidade}</span>
            <button type="button" data-aumentar="${id}" aria-label="Aumentar quantidade de ${escaparHtml(item.nome)}">+</button>
          </div>
        </div>
        <strong>${moeda.format(item.preco * quantidade)}</strong>
      </div>`;
  }).join("");

  itensEl.querySelectorAll("[data-aumentar]").forEach((b) =>
    b.addEventListener("click", () => alterarQuantidade(b.dataset.aumentar, 1)));
  itensEl.querySelectorAll("[data-diminuir]").forEach((b) =>
    b.addEventListener("click", () => alterarQuantidade(b.dataset.diminuir, -1)));

  carrinhoVazioEl.hidden = pedido.size > 0;
  document.getElementById("subtotal").textContent = moeda.format(subtotalPedido());
  const desconto = descontoPedido();
  document.getElementById("linha-desconto").hidden = desconto <= 0;
  if (desconto > 0) {
    document.getElementById("rotulo-desconto").textContent =
      `Desconto do cupom ${cupomAplicado} (−10%, demonstrativo)`;
    document.getElementById("desconto").textContent = `− ${moeda.format(desconto)}`;
  }
  totalEl.textContent = moeda.format(totalPedido());
  document.getElementById("barra-mobile-texto").textContent = totalItens > 0
    ? `🧺 Ver pedido (${totalItens}) • ${moeda.format(totalPedido())}`
    : "🧺 Ver pedido";
  enviarEl.disabled = pedido.size === 0;
  document.getElementById("ir-pagamento").disabled = pedido.size === 0;
}

let avisoTimer;
function mostrarAviso(texto) {
  avisoEl.textContent = texto;
  avisoEl.hidden = false;
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => { avisoEl.hidden = true; }, 2600);
}

let abridorCarrinho = null;
function abrirCarrinho(evento) {
  abridorCarrinho = (evento && evento.currentTarget) || document.getElementById("abrir-carrinho");
  carrinhoEl.hidden = false;
  fundoEl.hidden = false;
  document.body.style.overflow = "hidden";
  ["abrir-carrinho", "abrir-carrinho-mobile"].forEach((id) =>
    document.getElementById(id).setAttribute("aria-expanded", "true"));
  document.getElementById("fechar-carrinho").focus();
}
function fecharCarrinho() {
  if (carrinhoEl.hidden) return;
  carrinhoEl.hidden = true;
  fundoEl.hidden = true;
  document.body.style.overflow = "";
  ["abrir-carrinho", "abrir-carrinho-mobile"].forEach((id) =>
    document.getElementById(id).setAttribute("aria-expanded", "false"));
  (abridorCarrinho || document.getElementById("abrir-carrinho")).focus();
}

document.getElementById("abrir-carrinho").addEventListener("click", abrirCarrinho);
document.getElementById("abrir-carrinho-mobile").addEventListener("click", abrirCarrinho);
document.getElementById("fechar-carrinho").addEventListener("click", fecharCarrinho);
fundoEl.addEventListener("click", fecharCarrinho);
document.addEventListener("keydown", (evento) => {
  if (carrinhoEl.hidden) return;
  if (evento.key === "Escape") { fecharCarrinho(); return; }
  if (evento.key !== "Tab") return;
  // Foco preso dentro do pedido enquanto ele está aberto.
  const focaveis = [...carrinhoEl.querySelectorAll(
    'button:not([disabled]), input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'
  )].filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!focaveis.length) return;
  const primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1];
  if (evento.shiftKey && document.activeElement === primeiro) {
    evento.preventDefault(); ultimo.focus();
  } else if (!evento.shiftKey && document.activeElement === ultimo) {
    evento.preventDefault(); primeiro.focus();
  } else if (!carrinhoEl.contains(document.activeElement)) {
    evento.preventDefault(); primeiro.focus();
  }
});
buscaEl.addEventListener("input", () => { salvarBuscaFiltro(); renderizarCardapio(); });
document.getElementById("limpar-busca").addEventListener("click", () => {
  buscaEl.value = "";
  categoriaAtiva = "Todos";
  salvarBuscaFiltro();
  montarFiltros();
  renderizarCardapio();
  buscaEl.focus();
  mostrarAviso("Busca e filtro limpos.");
});

enviarEl.addEventListener("click", () => {
  if (!validarHorarioRetirada()) return;
  const nome = document.getElementById("nome-cliente").value.trim();
  const observacoes = document.getElementById("observacoes").value.trim();
  const linhas = [...pedido.entries()].map(([id, quantidade]) => {
    const item = itemPorId(id);
    /* O detalhe (combo montado, divisão do grupo, sugestão do orçamento)
       vai junto na mensagem, para a casa receber o pedido completo. */
    return `• ${quantidade}x ${item.nome} — ${moeda.format(item.preco * quantidade)}`
      + (item.detalhe ? `\n  ${item.detalhe}` : "");
  });
  const mensagem = [
    "Olá! Quero fazer um pedido pelo cardápio digital:",
    "",
    ...linhas,
    "",
    `Subtotal: ${moeda.format(subtotalPedido())}`,
    descontoPedido() > 0
      ? `Desconto do cupom ${cupomAplicado} (−10%, demonstrativo): − ${moeda.format(descontoPedido())}` : "",
    `Total: ${moeda.format(totalPedido())}`,
    `Preparo estimado: ~${Math.max(...[...pedido.keys()].map((id) => itemPorId(id).tempoPreparoMin || 0))} min (estimativa demonstrativa)`,
    `Retirada: ${horarioRetiradaTexto()}`,
    window.formaPagamentoDemo ? `Pagamento: ${window.formaPagamentoDemo}` : "",
    nome ? `Nome: ${nome}` : "",
    observacoes ? `Observações: ${observacoes}` : ""
  ].filter(Boolean).join("\n");

  // Número fictício de demonstração: num projeto real, abre o WhatsApp do restaurante.
  salvarUltimoPedido();
  window.open(`https://wa.me/${WHATSAPP_DEMONSTRATIVO}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener");
  mostrarAviso("Pedido montado! (demonstração — nenhum pedido real é enviado)");
});

/* ---------- Horário de retirada (demonstrativo) ----------
   Opções geradas a partir dos horários fictícios exibidos na página.
   Na segunda (folga), oferece os horários de terça. */
function formatarHora(minutos) {
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return `${h}h${String(m).padStart(2, "0")}`;
}
function diaRetirada() {
  const hoje = new Date().getDay();
  return HORARIOS_CASA[hoje] ? hoje : (hoje + 1) % 7; // segunda -> terça
}
function gerarHorariosRetirada() {
  const select = document.getElementById("horario-retirada");
  const dia = diaRetirada();
  const [abre, fecha] = HORARIOS_CASA[dia];
  const ehHoje = dia === new Date().getDay();
  const rotuloDia = ehHoje ? "hoje" : NOMES_DIA[dia];
  const opcoes = ['<option value="">Selecione um horário</option>'];
  if (ehHoje) opcoes.push('<option value="o-mais-rapido">O quanto antes (dentro do horário da casa)</option>');
  for (let min = abre * 60; min <= fecha * 60 - 30; min += 30) {
    const texto = ehHoje ? formatarHora(min) : `${NOMES_DIA[dia]} às ${formatarHora(min)}`;
    opcoes.push(`<option value="${min}">${texto}</option>`);
  }
  select.innerHTML = opcoes.join("");
  document.getElementById("horario-retirada-nota").textContent = ehHoje
    ? `Horários demonstrativos de hoje (${NOMES_DIA[dia]}): ${formatarHora(abre * 60)} às ${formatarHora(fecha * 60)}, retirada a cada 30 minutos.`
    : `Segunda é folga na casa (demonstrativo). Horários de retirada de ${rotuloDia}: ${formatarHora(abre * 60)} às ${formatarHora(fecha * 60)}.`;
}
function horarioRetiradaTexto() {
  const select = document.getElementById("horario-retirada");
  const opcao = select.options[select.selectedIndex];
  return opcao && select.value ? opcao.textContent.trim() : "não informado";
}
function validarHorarioRetirada() {
  const select = document.getElementById("horario-retirada");
  const dia = diaRetirada();
  const [abre, fecha] = HORARIOS_CASA[dia];
  const valor = select.value;
  const dentroDoHorario = valor === "o-mais-rapido"
    || (valor !== "" && Number(valor) >= abre * 60 && Number(valor) <= fecha * 60);
  if (!dentroDoHorario) {
    mostrarAviso(`Escolha um horário de retirada dentro do funcionamento (${formatarHora(abre * 60)} às ${formatarHora(fecha * 60)}, demonstrativo).`);
    if (carrinhoEl.hidden) abrirCarrinho();
    select.focus();
    return false;
  }
  return true;
}

/* ---------- Cupom do dia (demonstrativo) ---------- */
function aplicarCupom(codigo) {
  const digitado = (codigo || "").trim().toUpperCase();
  const mensagem = document.getElementById("cupom-mensagem");
  if (digitado && digitado === codigoCupomDoDia()) {
    cupomAplicado = digitado;
    mensagem.textContent = `Cupom ${digitado} aplicado: −10% no resumo abaixo (demonstração, sem promoção real).`;
    mostrarAviso(`Cupom ${digitado} aplicado (−10%, demonstrativo) 🎟️`);
  } else {
    cupomAplicado = "";
    mensagem.textContent = `Código não reconhecido. O cupom demonstrativo de hoje é ${codigoCupomDoDia()} (−10%).`;
    if (digitado) mostrarAviso("Cupom não reconhecido — confira o código do dia na página.");
  }
  atualizarCarrinho();
  return Boolean(cupomAplicado);
}
document.getElementById("aplicar-cupom").addEventListener("click", () =>
  aplicarCupom(document.getElementById("cupom").value));
document.getElementById("cupom").addEventListener("keydown", (evento) => {
  if (evento.key === "Enter") { evento.preventDefault(); aplicarCupom(evento.target.value); }
});
document.getElementById("usar-cupom-dia").addEventListener("click", () => {
  document.getElementById("cupom").value = codigoCupomDoDia();
  aplicarCupom(codigoCupomDoDia());
});

/* ---------- Peça de novo: último pedido salvo neste navegador ---------- */
function salvarUltimoPedido() {
  if (pedido.size === 0) return;
  try {
    localStorage.setItem(CHAVE_ULTIMO_PEDIDO, JSON.stringify({
      itens: [...pedido.entries()].map(([id, quantidade]) => ({ id, quantidade })),
      personalizados: [...pedido.keys()]
        .filter((id) => itensPersonalizados.has(id))
        .map((id) => ({ id, ...itensPersonalizados.get(id) })),
      salvoEm: Date.now()
    }));
  } catch { /* navegador sem armazenamento disponível: segue sem salvar */ }
  atualizarPecaDeNovo();
}
function lerUltimoPedido() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE_ULTIMO_PEDIDO) || "null");
    if (!dados || !Array.isArray(dados.itens)) return null;
    // Recupera combos montados salvos, validando cada campo antes de usar.
    if (Array.isArray(dados.personalizados)) {
      dados.personalizados.forEach((item) => {
        if (item && typeof item.id === "string"
          && /^(combo-montado|grupo|orcamento):/.test(item.id)
          && typeof item.nome === "string" && item.nome.length <= 160
          && Number(item.preco) > 0 && Number(item.preco) < 100000) {
          itensPersonalizados.set(item.id, {
            nome: item.nome, preco: Number(item.preco),
            tempoPreparoMin: Math.min(180, Math.max(0, Number(item.tempoPreparoMin) || 0)),
            detalhe: typeof item.detalhe === "string" ? item.detalhe.slice(0, 1200) : ""
          });
        }
      });
    }
    const itens = dados.itens.filter((i) => itemPorId(i.id) && Number(i.quantidade) > 0);
    return itens.length ? { itens, salvoEm: dados.salvoEm } : null;
  } catch { return null; }
}
function atualizarPecaDeNovo() {
  const bloco = document.getElementById("peca-de-novo");
  const ultimo = lerUltimoPedido();
  bloco.hidden = !ultimo;
  if (!ultimo) return;
  const resumo = ultimo.itens
    .map((i) => `${i.quantidade}x ${itemPorId(i.id).nome}`).join(", ");
  const quando = ultimo.salvoEm
    ? ` (salvo em ${new Date(ultimo.salvoEm).toLocaleDateString("pt-BR")})` : "";
  document.getElementById("peca-de-novo-resumo").textContent =
    `Seu último pedido demonstrativo${quando}: ${resumo}.`;
}
document.getElementById("recarregar-pedido").addEventListener("click", () => {
  const ultimo = lerUltimoPedido();
  if (!ultimo) { atualizarPecaDeNovo(); return; }
  pedido.clear();
  ultimo.itens.forEach((i) => pedido.set(i.id, Number(i.quantidade)));
  atualizarCarrinho();
  abrirCarrinho();
  mostrarAviso("Último pedido recarregado no carrinho 🧺");
});
document.getElementById("limpar-ultimo-pedido").addEventListener("click", () => {
  try { localStorage.removeItem(CHAVE_ULTIMO_PEDIDO); } catch { /* sem armazenamento */ }
  atualizarPecaDeNovo();
  mostrarAviso("Pedido salvo apagado deste navegador.");
});

document.getElementById("cupom-codigo-dia").textContent = codigoCupomDoDia();
gerarHorariosRetirada();
atualizarPecaDeNovo();

/* ---------- Combo montável: prato + bebida + sobremesa ----------
   Preço fechado com 15% sobre a soma, economia mostrada antes de
   adicionar. Entra no carrinho como um item só, com as escolhas
   no nome (vale para total, WhatsApp e confirmação). */
function opcoesCombo(categorias) {
  return CARDAPIO.filter((item) => categorias.includes(item.categoria));
}
function preencherSelectCombo(id, itens) {
  document.getElementById(id).innerHTML = itens.map((item) =>
    `<option value="${item.id}">${item.nome} — ${moeda.format(item.preco)} (~${item.tempoPreparoMin} min*)</option>`
  ).join("");
}
function escolhasCombo() {
  return ["combo-prato", "combo-bebida", "combo-sobremesa"]
    .map((id) => itemPorId(document.getElementById(id).value)).filter(Boolean);
}
function precosCombo() {
  const soma = escolhasCombo().reduce((total, item) => total + item.preco, 0);
  const preco = Math.round(soma * (1 - COMBO_DESCONTO) * 100) / 100;
  return { soma, preco, economia: Math.round((soma - preco) * 100) / 100 };
}
function atualizarResumoCombo() {
  const { soma, preco, economia } = precosCombo();
  const tempo = Math.max(...escolhasCombo().map((item) => item.tempoPreparoMin || 0));
  document.getElementById("combo-soma").textContent = moeda.format(soma);
  document.getElementById("combo-preco").textContent = moeda.format(preco);
  document.getElementById("combo-economia").textContent =
    `${moeda.format(economia)} (15%)`;
  document.getElementById("combo-tempo").textContent = `~${tempo} min*`;
}
preencherSelectCombo("combo-prato", opcoesCombo(["Pratos principais", "Lanches"]));
preencherSelectCombo("combo-bebida", opcoesCombo(["Bebidas"]));
preencherSelectCombo("combo-sobremesa", opcoesCombo(["Sobremesas"]));
["combo-prato", "combo-bebida", "combo-sobremesa"].forEach((id) =>
  document.getElementById(id).addEventListener("change", atualizarResumoCombo));
atualizarResumoCombo();
document.getElementById("adicionar-combo").addEventListener("click", () => {
  const escolhas = escolhasCombo();
  if (escolhas.length !== 3) return;
  const { soma, preco, economia } = precosCombo();
  const id = `combo-montado:${escolhas.map((item) => item.id).join("+")}`;
  itensPersonalizados.set(id, {
    nome: `Combo montado: ${escolhas.map((item) => item.nome).join(" + ")}`,
    preco,
    tempoPreparoMin: Math.max(...escolhas.map((item) => item.tempoPreparoMin || 0)),
    detalhe: `Preço fechado do combo: ${moeda.format(preco)} (itens separados somam ${moeda.format(soma)}; economia de ${moeda.format(economia)})`
  });
  pedido.set(id, (pedido.get(id) || 0) + 1);
  atualizarCarrinho();
  mostrarAviso(`Combo montado adicionado por ${moeda.format(preco)} (economia de ${moeda.format(economia)}) 🧺`);
});

/* ---------- Cardápio do dia + contagem do almoço ----------
   Almoço demonstrativo das 11h às 15h nos dias de funcionamento
   (coerente com os horários exibidos: a casa abre às 11h e segunda
   é folga). O prato do dia roda por dia da semana, sempre um item
   real do cardápio, com o preço do cardápio. Fora do horário, a
   página mostra honestamente quando é o próximo almoço. */
const ALMOCO_INICIO = 11;
const ALMOCO_FIM = 15;
const PRATO_DO_DIA = {
  0: "combo",        // domingo: Combo Família Brasa
  2: "frango",       // terça
  3: "risoto",       // quarta
  4: "burger",       // quinta
  5: "picanha",      // sexta
  6: "combo-casal"   // sábado
  // segunda (1) é folga: vale o prato de terça, o próximo almoço
};

function proximoAlmoco(agora) {
  for (let deslocamento = 0; deslocamento < 8; deslocamento++) {
    const data = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + deslocamento);
    const dia = data.getDay();
    if (!HORARIOS_CASA[dia]) continue; // segunda: folga
    const inicio = new Date(data); inicio.setHours(ALMOCO_INICIO, 0, 0, 0);
    const fim = new Date(data); fim.setHours(ALMOCO_FIM, 0, 0, 0);
    if (agora < fim) {
      return { dia, inicio, fim, emAndamento: agora >= inicio, hoje: deslocamento === 0 };
    }
  }
  return null;
}

/* Contagem visual, com segundos (aria-hidden no HTML). */
function formatarDuracao(ms) {
  const seg = Math.max(0, Math.floor(ms / 1000));
  const dias = Math.floor(seg / 86400);
  const h = Math.floor((seg % 86400) / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = seg % 60;
  if (dias > 0) return `${dias} ${dias === 1 ? "dia" : "dias"} e ${h}h`;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
/* Versão falada (aria-live): só horas/minutos, para não anunciar a cada segundo. */
function formatarDuracaoFalada(ms) {
  const minutos = Math.max(0, Math.ceil(ms / 60000));
  const dias = Math.floor(minutos / 1440);
  const h = Math.floor((minutos % 1440) / 60);
  const m = minutos % 60;
  if (dias > 0) return `${dias} ${dias === 1 ? "dia" : "dias"} e ${h}h`;
  if (h > 0) return m > 0 ? `${h}h ${m}min` : `${h}h`;
  return `${m}min`;
}

let pratoDiaAtualId = "";
function definirTextoSeMudou(id, texto) {
  const el = document.getElementById(id);
  if (el && el.textContent !== texto) el.textContent = texto;
}
function atualizarPratoDoDia() {
  const agora = new Date();
  const almoco = proximoAlmoco(agora);
  if (!almoco) return;
  const item = itemPorId(PRATO_DO_DIA[almoco.dia]) || CARDAPIO[0];

  if (item.id !== pratoDiaAtualId) {
    pratoDiaAtualId = item.id;
    const imagem = document.getElementById("prato-dia-imagem");
    imagem.src = item.imagem;
    imagem.alt = `Foto ilustrativa de ${item.nome}`;
    definirTextoSeMudou("prato-dia-nome", item.nome);
    definirTextoSeMudou("prato-dia-descricao", item.descricao);
    definirTextoSeMudou("prato-dia-preco", moeda.format(item.preco));
    definirTextoSeMudou("prato-dia-tempo", item.tempoPreparoMin
      ? `• preparo estimado ~${item.tempoPreparoMin} min*` : "");
    definirTextoSeMudou("adicionar-prato-dia",
      `Adicionar ${item.nome} ao pedido — ${moeda.format(item.preco)}`);
  }
  definirTextoSeMudou("prato-dia-selo", almoco.hoje
    ? `Cardápio do dia • ${NOMES_DIA[almoco.dia]} • demonstrativo`
    : `Próximo cardápio do dia • ${NOMES_DIA[almoco.dia]} • demonstrativo`);

  if (almoco.emAndamento) {
    definirTextoSeMudou("almoco-rotulo",
      `Almoço de hoje servido até às ${ALMOCO_FIM}h. Tempo que falta:`);
    definirTextoSeMudou("almoco-contagem", formatarDuracao(almoco.fim - agora));
    definirTextoSeMudou("almoco-status",
      `O almoço de hoje vai até às ${ALMOCO_FIM}h — faltam ${formatarDuracaoFalada(almoco.fim - agora)}.`);
  } else {
    const quando = almoco.hoje
      ? `hoje às ${ALMOCO_INICIO}h`
      : `${NOMES_DIA[almoco.dia]} às ${ALMOCO_INICIO}h`;
    const folga = agora.getDay() === 1 ? "Segunda é folga da casa. " : "";
    definirTextoSeMudou("almoco-rotulo",
      `${folga}Fora do horário de almoço agora. Próximo almoço: ${quando}. Começa em:`);
    definirTextoSeMudou("almoco-contagem", formatarDuracao(almoco.inicio - agora));
    definirTextoSeMudou("almoco-status",
      `${folga}O próximo almoço é ${quando}, daqui a ${formatarDuracaoFalada(almoco.inicio - agora)}.`);
  }
}
document.getElementById("adicionar-prato-dia").addEventListener("click", () => {
  if (pratoDiaAtualId) adicionar(pratoDiaAtualId);
});
atualizarPratoDoDia();
setInterval(atualizarPratoDoDia, 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) atualizarPratoDoDia();
});

/* ---------- Pedido para grupos ----------
   Um prato (e quantidade) por pessoa, nome opcional. O grupo entra
   no carrinho como um item só, com subtotal por pessoa e a divisão
   igual descritos no detalhe — assim carrinho, WhatsApp e
   confirmação mostram a mesma conta, sem quebrar o fluxo normal. */
const GRUPO_MIN = 2;
const GRUPO_MAX = 12;
const pratosGrupo = CARDAPIO.filter((item) =>
  ["Pratos principais", "Lanches", "Combos", "Entradas"].includes(item.categoria));
const padroesGrupo = ["frango", "risoto", "burger", "salada"];
let grupo = padroesGrupo.map((itemId) => ({ nome: "", itemId, quantidade: 1 }));

const nomePessoaGrupo = (indice) => grupo[indice].nome.trim() || `Pessoa ${indice + 1}`;
function subtotalPessoaGrupo(pessoa) {
  const item = pessoa.itemId ? itemPorId(pessoa.itemId) : null;
  return item ? item.preco * pessoa.quantidade : 0;
}
const totalGrupo = () => grupo.reduce((soma, pessoa) => soma + subtotalPessoaGrupo(pessoa), 0);

function atualizarResumoGrupo() {
  grupo.forEach((pessoa, indice) => {
    const el = document.getElementById(`grupo-subtotal-${indice + 1}`);
    if (el) el.textContent = moeda.format(subtotalPessoaGrupo(pessoa));
  });
  const total = totalGrupo();
  document.getElementById("grupo-total").textContent = moeda.format(total);
  document.getElementById("grupo-divisao-rotulo").textContent =
    `Dividindo igualmente entre ${grupo.length} pessoas`;
  document.getElementById("grupo-por-pessoa").textContent =
    `${moeda.format(total / grupo.length)} por pessoa`;
  document.getElementById("adicionar-grupo").disabled = total <= 0;
}

function renderizarGrupo() {
  document.getElementById("grupo-linhas").innerHTML = grupo.map((pessoa, indice) => `
    <div class="grupo-linha">
      <span class="grupo-numero" aria-hidden="true">${indice + 1}</span>
      <label class="campo-combo">Nome (opcional)
        <input type="text" id="grupo-nome-${indice + 1}" data-grupo-nome="${indice}"
          maxlength="30" placeholder="Pessoa ${indice + 1}" autocomplete="off"
          value="${escaparHtml(pessoa.nome)}">
      </label>
      <label class="campo-combo">Prato
        <select id="grupo-prato-${indice + 1}" data-grupo-prato="${indice}">
          <option value=""${pessoa.itemId ? "" : " selected"}>Sem prato (só acompanhar)</option>
          ${pratosGrupo.map((item) =>
            `<option value="${item.id}"${pessoa.itemId === item.id ? " selected" : ""}>${item.nome} — ${moeda.format(item.preco)}</option>`).join("")}
        </select>
      </label>
      <label class="campo-combo">Qtd.
        <input type="number" id="grupo-qtd-${indice + 1}" data-grupo-qtd="${indice}"
          min="1" max="10" step="1" value="${pessoa.quantidade}" inputmode="numeric"
          ${pessoa.itemId ? "" : "disabled"}>
      </label>
      <strong class="grupo-subtotal" id="grupo-subtotal-${indice + 1}"
        aria-label="Subtotal da pessoa ${indice + 1}">${moeda.format(subtotalPessoaGrupo(pessoa))}</strong>
    </div>`).join("");

  document.querySelectorAll("[data-grupo-nome]").forEach((campo) =>
    campo.addEventListener("input", () => {
      grupo[Number(campo.dataset.grupoNome)].nome = campo.value.slice(0, 30);
    }));
  document.querySelectorAll("[data-grupo-prato]").forEach((campo) =>
    campo.addEventListener("change", () => {
      const indice = Number(campo.dataset.grupoPrato);
      grupo[indice].itemId = campo.value;
      document.getElementById(`grupo-qtd-${indice + 1}`).disabled = !campo.value;
      atualizarResumoGrupo();
    }));
  document.querySelectorAll("[data-grupo-qtd]").forEach((campo) =>
    campo.addEventListener("change", () => {
      const indice = Number(campo.dataset.grupoQtd);
      grupo[indice].quantidade = Math.min(10, Math.max(1, Math.round(Number(campo.value) || 1)));
      campo.value = grupo[indice].quantidade;
      atualizarResumoGrupo();
    }));
  atualizarResumoGrupo();
}

document.getElementById("grupo-pessoas").addEventListener("change", (evento) => {
  const quantidade = Math.min(GRUPO_MAX,
    Math.max(GRUPO_MIN, Math.round(Number(evento.target.value) || GRUPO_MIN)));
  evento.target.value = quantidade;
  while (grupo.length < quantidade) {
    grupo.push({ nome: "", itemId: padroesGrupo[grupo.length % padroesGrupo.length], quantidade: 1 });
  }
  grupo = grupo.slice(0, quantidade);
  renderizarGrupo();
});

document.getElementById("adicionar-grupo").addEventListener("click", () => {
  const total = totalGrupo();
  if (total <= 0) {
    mostrarAviso("Escolha o prato de pelo menos uma pessoa do grupo.");
    return;
  }
  const porPessoa = total / grupo.length;
  const detalhe = grupo.map((pessoa, indice) => {
    const item = pessoa.itemId ? itemPorId(pessoa.itemId) : null;
    return item
      ? `${nomePessoaGrupo(indice)}: ${pessoa.quantidade}x ${item.nome} (${moeda.format(subtotalPessoaGrupo(pessoa))})`
      : `${nomePessoaGrupo(indice)}: sem prato`;
  }).join("; ") + `. Divisão igual: ${moeda.format(porPessoa)} por pessoa (${grupo.length} pessoas).`;
  const id = `grupo:${Date.now()}`;
  itensPersonalizados.set(id, {
    nome: `Pedido para grupo (${grupo.length} pessoas)`,
    preco: Math.round(total * 100) / 100,
    tempoPreparoMin: Math.max(0, ...grupo.map((pessoa) =>
      pessoa.itemId ? (itemPorId(pessoa.itemId).tempoPreparoMin || 0) : 0)),
    detalhe
  });
  pedido.set(id, 1);
  atualizarCarrinho();
  mostrarAviso(`Pedido do grupo adicionado: ${moeda.format(total)} (${moeda.format(porPessoa)} por pessoa) 🧺`);
});
renderizarGrupo();

/* ---------- Atendimento inicial: orçamento em 4 perguntas ----------
   A sugestão por pessoa é montada só com preços reais do cardápio:
   prato (+ bebida e sobremesa quando cabem na faixa indicada; com
   os três itens vale o mesmo preço fechado do combo montável,
   −15%). É estimativa demonstrativa: preço final, disponibilidade
   e taxa de entrega são confirmados pela casa. */
function montarKitOrcamento(tetoPorPessoa) {
  const principais = CARDAPIO.filter((item) =>
    ["Pratos principais", "Lanches", "Entradas"].includes(item.categoria));
  const bebidas = CARDAPIO.filter((item) => item.categoria === "Bebidas");
  const sobremesas = CARDAPIO.filter((item) => item.categoria === "Sobremesas");
  let melhor = null;
  principais.forEach((principal) => {
    [null, ...bebidas].forEach((bebida) => {
      [null, ...sobremesas].forEach((sobremesa) => {
        const itens = [principal, bebida, sobremesa].filter(Boolean);
        const soma = itens.reduce((total, item) => total + item.preco, 0);
        const preco = itens.length === 3
          ? Math.round(soma * (1 - COMBO_DESCONTO) * 100) / 100
          : Math.round(soma * 100) / 100;
        if (tetoPorPessoa && preco > tetoPorPessoa) return;
        /* Prefere o kit mais completo e, dentro da faixa, o que
           melhor aproveita o valor indicado (sem passar dele). */
        const pontos = itens.length * 100000 + preco;
        if (!melhor || pontos > melhor.pontos) {
          melhor = { itens, soma, preco, pontos,
            economiaCombo: itens.length === 3 ? Math.round((soma - preco) * 100) / 100 : 0 };
        }
      });
    });
  });
  return melhor;
}

let ultimoOrcamento = null;
document.getElementById("gerar-orcamento").addEventListener("click", () => {
  const campoPessoas = document.getElementById("orc-pessoas");
  const pessoas = Math.min(50, Math.max(1, Math.round(Number(campoPessoas.value) || 0)));
  if (!pessoas) {
    mostrarAviso("Informe para quantas pessoas é o orçamento (de 1 a 50).");
    campoPessoas.focus();
    return;
  }
  campoPessoas.value = pessoas;
  const ocasiao = document.getElementById("orc-ocasiao").value;
  const entrega = document.querySelector('input[name="orc-entrega"]:checked').value;
  const faixa = document.getElementById("orc-faixa").value;
  const teto = faixa === "livre" ? null : Number(faixa);
  const kit = montarKitOrcamento(teto);
  if (!kit) {
    mostrarAviso("Não achamos uma sugestão nessa faixa. Tente uma faixa maior.");
    return;
  }
  const total = Math.round(kit.preco * pessoas * 100) / 100;
  ultimoOrcamento = { pessoas, ocasiao, entrega, teto, kit, total };

  document.getElementById("orc-resultado-titulo").textContent =
    `Sua estimativa para ${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"} (${ocasiao})`;
  document.getElementById("orc-itens").innerHTML =
    kit.itens.map((item) =>
      `<li><span>${item.nome} (por pessoa)</span><strong>${moeda.format(item.preco)}</strong></li>`).join("")
    + (kit.economiaCombo > 0
      ? `<li class="orcamento-economia"><span>Preço fechado do combo (−15%, por pessoa)</span><strong>− ${moeda.format(kit.economiaCombo)}</strong></li>`
      : "");
  document.getElementById("orc-por-pessoa").textContent = moeda.format(kit.preco);
  document.getElementById("orc-total-rotulo").textContent =
    `Total estimado para ${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"}`;
  document.getElementById("orc-total").textContent = moeda.format(total);
  document.getElementById("orc-nota").textContent =
    (teto
      ? `Sugestão dentro da faixa de até ${moeda.format(teto)} por pessoa que você indicou. `
      : "Sugestão completa da casa, sem faixa definida. ")
    + (entrega === "entrega"
      ? "Taxa de entrega não incluída — a casa confirma o valor e a área atendida. "
      : "Retirada no balcão, sem taxa. ")
    + "Estimativa demonstrativa com preços do cardápio; o preço final e a disponibilidade são confirmados pela casa, sem compromisso.";

  const resultado = document.getElementById("orc-resultado");
  resultado.hidden = false;
  resultado.tabIndex = -1;
  resultado.focus({ preventScroll: false });
});

document.getElementById("orc-whatsapp").addEventListener("click", () => {
  if (!ultimoOrcamento) return;
  const { pessoas, ocasiao, entrega, teto, kit, total } = ultimoOrcamento;
  const mensagem = [
    "Olá! Montei um orçamento rápido na página e queria confirmar:",
    "",
    `Ocasião: ${ocasiao}`,
    `Pessoas: ${pessoas}`,
    entrega === "entrega" ? "Entrega (taxa a confirmar)" : "Retirada no balcão",
    teto ? `Faixa indicada: até ${moeda.format(teto)} por pessoa` : "Sem faixa definida",
    "",
    `Sugestão por pessoa: ${kit.itens.map((item) => item.nome).join(" + ")} — ${moeda.format(kit.preco)}`
      + (kit.economiaCombo > 0 ? " (preço fechado do combo, −15%)" : ""),
    `Total estimado: ${moeda.format(total)}`,
    "",
    "É uma estimativa da página. Podem confirmar o preço final, a disponibilidade"
      + (entrega === "entrega" ? " e a taxa de entrega?" : "?")
  ].join("\n");
  // Número fictício de demonstração: num projeto real, abre o WhatsApp do restaurante.
  window.open(`https://wa.me/${WHATSAPP_DEMONSTRATIVO}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener");
  mostrarAviso("Orçamento montado! (demonstração — nenhuma mensagem real é enviada)");
});

document.getElementById("orc-adicionar").addEventListener("click", () => {
  if (!ultimoOrcamento) return;
  const { pessoas, ocasiao, entrega, kit, total } = ultimoOrcamento;
  const id = `orcamento:${Date.now()}`;
  itensPersonalizados.set(id, {
    nome: `Sugestão de orçamento: ${ocasiao} (${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"})`,
    preco: total,
    tempoPreparoMin: Math.max(0, ...kit.itens.map((item) => item.tempoPreparoMin || 0)),
    detalhe: `Por pessoa: ${kit.itens.map((item) => item.nome).join(" + ")} (${moeda.format(kit.preco)}); `
      + `${entrega === "entrega" ? "entrega, taxa a confirmar" : "retirada no balcão"}; `
      + "estimativa demonstrativa, preço final a confirmar pela casa."
  });
  pedido.set(id, 1);
  atualizarCarrinho();
  mostrarAviso(`Sugestão do orçamento adicionada ao pedido: ${moeda.format(total)} 🧺`);
});

/* ---------- Tema claro/escuro ----------
   Começa pela preferência do aparelho (prefers-color-scheme, lida
   no <head> para não piscar); o botão troca e a escolha fica salva. */
function aplicarTema(tema, salvar) {
  document.documentElement.dataset.tema = tema;
  const claro = tema === "claro";
  const botao = document.getElementById("alternar-tema");
  botao.setAttribute("aria-pressed", String(claro));
  botao.setAttribute("aria-label", claro ? "Ativar tema escuro" : "Ativar tema claro");
  document.getElementById("icone-tema").textContent = claro ? "🌙" : "☀️";
  document.getElementById("texto-tema").textContent = claro ? "Tema escuro" : "Tema claro";
  const meta = document.getElementById("meta-tema");
  if (meta) meta.content = claro ? "#fdf6ec" : "#17100c";
  if (salvar) { try { localStorage.setItem(CHAVE_TEMA, tema); } catch { /* sem armazenamento */ } }
}
aplicarTema(document.documentElement.dataset.tema === "claro" ? "claro" : "escuro", false);
document.getElementById("alternar-tema").addEventListener("click", () => {
  aplicarTema(document.documentElement.dataset.tema === "claro" ? "escuro" : "claro", true);
});
window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", (evento) => {
  let salvo = null;
  try { salvo = localStorage.getItem(CHAVE_TEMA); } catch { /* sem armazenamento */ }
  if (salvo !== "claro" && salvo !== "escuro") {
    aplicarTema(evento.matches ? "claro" : "escuro", false);
  }
});

// Animações suaves ao rolar, respeitando quem prefere menos movimento.
const observador = new IntersectionObserver((entradas) => {
  entradas.forEach((entrada) => {
    if (entrada.isIntersecting) {
      entrada.target.classList.add("visivel");
      observador.unobserve(entrada.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".revelar").forEach((el) => observador.observe(el));

montarFiltros();
renderizarCardapio();
atualizarCarrinho();

/* ---------- Pagamento demonstrativo ----------
   Simulação visual de checkout: nenhum pagamento real é processado,
   nenhum dado de cartão sai desta página ou fica armazenado.
   Em produção, o pagamento entra por um provedor reconhecido
   (gateway de Pix/cartão), sem armazenar cartão no site. */
const pagamentoDemo = { total: 0, forma: "pix", aoEnviarWhats: null, aoNovoPedido: null };
window.formaPagamentoDemo = "";

function pgtoMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function pgtoDesenharQr() {
  const canvas = document.getElementById("pgto-qr");
  const ctx = canvas.getContext("2d");
  const modulos = 25, tamanho = canvas.width / modulos;
  let semente = Math.round(pagamentoDemo.total * 100) + 42;
  const aleatorio = () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648; };
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#111111";
  for (let y = 0; y < modulos; y++) for (let x = 0; x < modulos; x++)
    if (aleatorio() > 0.52) ctx.fillRect(x * tamanho, y * tamanho, tamanho, tamanho);
  // Cantos no estilo dos marcadores de um QR de verdade (só ilustração).
  const marcador = (mx, my) => {
    ctx.fillStyle = "#111"; ctx.fillRect(mx * tamanho, my * tamanho, 7 * tamanho, 7 * tamanho);
    ctx.fillStyle = "#fff"; ctx.fillRect((mx + 1) * tamanho, (my + 1) * tamanho, 5 * tamanho, 5 * tamanho);
    ctx.fillStyle = "#111"; ctx.fillRect((mx + 2) * tamanho, (my + 2) * tamanho, 3 * tamanho, 3 * tamanho);
  };
  marcador(0, 0); marcador(modulos - 7, 0); marcador(0, modulos - 7);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(canvas.width / 2 - 34, canvas.height / 2 - 13, 68, 26);
  ctx.fillStyle = "#b3261e"; ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("DEMO", canvas.width / 2, canvas.height / 2 + 1);
}

function pgtoAtualizarParcelas() {
  const select = document.getElementById("pgto-parcelas");
  select.innerHTML = [1, 2, 3, 4, 5, 6].map((n) =>
    `<option value="${n}">${n}x de ${pgtoMoeda(pagamentoDemo.total / n)}${n === 1 ? " à vista" : " sem juros (demonstrativo)"}</option>`
  ).join("");
}

function pgtoMostrarPainel() {
  const forma = document.querySelector('input[name="pgto-forma"]:checked').value;
  pagamentoDemo.forma = forma;
  ["pix", "cartao", "local"].forEach((f) => {
    document.getElementById(`pgto-painel-${f}`).hidden = f !== forma;
  });
  document.getElementById("pgto-erro").hidden = true;
}

function abrirPagamentoDemo(total, aoEnviarWhats, aoNovoPedido) {
  pagamentoDemo.total = total;
  pagamentoDemo.aoEnviarWhats = aoEnviarWhats;
  pagamentoDemo.aoNovoPedido = aoNovoPedido;
  document.getElementById("pgto-total").textContent = pgtoMoeda(total);
  document.getElementById("pgto-etapa").hidden = false;
  document.getElementById("pgto-confirmacao").hidden = true;
  document.querySelector('input[name="pgto-forma"][value="pix"]').checked = true;
  pgtoMostrarPainel();
  pgtoDesenharQr();
  pgtoAtualizarParcelas();
  const modal = document.getElementById("pgto-modal");
  if (!modal.open) modal.showModal();
}

function pgtoErro(mensagem, campoId) {
  const erro = document.getElementById("pgto-erro");
  erro.textContent = mensagem;
  erro.hidden = false;
  if (campoId) document.getElementById(campoId).focus();
}

function pgtoValidarCartao() {
  const numero = document.getElementById("pgto-cartao-numero").value.replace(/\D/g, "");
  if (numero.length !== 16) { pgtoErro("Confira o número do cartão de teste: são 16 dígitos (ex.: 4242 4242 4242 4242).", "pgto-cartao-numero"); return false; }
  // Conferência de formato (dígito verificador), só para a demonstração parecer real.
  let soma = 0;
  for (let i = 0; i < 16; i++) {
    let d = Number(numero[15 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    soma += d;
  }
  if (soma % 10 !== 0) { pgtoErro("Esse número não passa na conferência de formato. Use o cartão de teste 4242 4242 4242 4242.", "pgto-cartao-numero"); return false; }
  if (document.getElementById("pgto-cartao-nome").value.trim().length < 3) {
    pgtoErro("Informe um nome de teste para o cartão.", "pgto-cartao-nome"); return false;
  }
  const validade = document.getElementById("pgto-cartao-validade").value;
  const partes = validade.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!partes) { pgtoErro("Validade no formato MM/AA, ex.: 12/30.", "pgto-cartao-validade"); return false; }
  const agora = new Date();
  const anoValidade = 2000 + Number(partes[2]);
  if (anoValidade < agora.getFullYear() || (anoValidade === agora.getFullYear() && Number(partes[1]) < agora.getMonth() + 1)) {
    pgtoErro("Essa validade já passou. Use uma data futura de teste, ex.: 12/30.", "pgto-cartao-validade"); return false;
  }
  if (!/^\d{3,4}$/.test(document.getElementById("pgto-cartao-cvv").value.trim())) {
    pgtoErro("CVV com 3 ou 4 dígitos (ex.: 123).", "pgto-cartao-cvv"); return false;
  }
  return true;
}

document.querySelectorAll('input[name="pgto-forma"]').forEach((radio) =>
  radio.addEventListener("change", pgtoMostrarPainel));

document.getElementById("pgto-cartao-numero").addEventListener("input", (e) => {
  const digitos = e.target.value.replace(/\D/g, "").slice(0, 16);
  e.target.value = digitos.replace(/(\d{4})(?=\d)/g, "$1 ");
});
document.getElementById("pgto-cartao-validade").addEventListener("input", (e) => {
  const digitos = e.target.value.replace(/\D/g, "").slice(0, 4);
  e.target.value = digitos.length > 2 ? digitos.slice(0, 2) + "/" + digitos.slice(2) : digitos;
});
document.getElementById("pgto-cartao-cvv").addEventListener("input", (e) => {
  e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4);
});

document.getElementById("pgto-copiar").addEventListener("click", async () => {
  const campo = document.getElementById("pgto-codigo-pix");
  try { await navigator.clipboard.writeText(campo.value); }
  catch { campo.select(); document.execCommand("copy"); }
  document.getElementById("pgto-copiar").textContent = "Copiado!";
  setTimeout(() => { document.getElementById("pgto-copiar").textContent = "Copiar"; }, 2000);
});

const PGTO_ROTULOS = { pix: "Pix (demonstrativo)", cartao: "Cartão de crédito (demonstrativo)", local: "Pagar no local / na entrega" };

document.getElementById("pgto-confirmar").addEventListener("click", () => {
  if (pagamentoDemo.forma === "cartao" && !pgtoValidarCartao()) return;
  document.getElementById("pgto-erro").hidden = true;
  let rotulo = PGTO_ROTULOS[pagamentoDemo.forma];
  if (pagamentoDemo.forma === "cartao") {
    const parcelas = document.getElementById("pgto-parcelas").value;
    rotulo += ` em ${parcelas}x de ${pgtoMoeda(pagamentoDemo.total / parcelas)}`;
  }
  window.formaPagamentoDemo = rotulo;
  document.getElementById("pgto-numero-pedido").textContent =
    "DEMO-" + Math.floor(100000 + Math.random() * 900000);
  document.getElementById("pgto-itens-resumo").textContent =
    [...pedido.entries()].map(([id, quantidade]) => {
      const item = itemPorId(id);
      return `${quantidade}x ${item.nome} (${moeda.format(item.preco * quantidade)})`
        + (item.detalhe ? ` — ${item.detalhe}` : "");
    }).join("; ") || "—";
  document.getElementById("pgto-forma-resumo").textContent = rotulo;
  document.getElementById("pgto-total-resumo").textContent = pgtoMoeda(pagamentoDemo.total);
  document.getElementById("pgto-retirada-resumo").textContent = horarioRetiradaTexto();
  document.getElementById("pgto-cupom-resumo").textContent = descontoPedido() > 0
    ? `${cupomAplicado} (−10% = − ${pgtoMoeda(descontoPedido())})` : "Nenhum";
  salvarUltimoPedido();
  // Limpa os campos do cartão de teste assim que a simulação termina.
  ["pgto-cartao-numero", "pgto-cartao-nome", "pgto-cartao-validade", "pgto-cartao-cvv"]
    .forEach((id) => { document.getElementById(id).value = ""; });
  document.getElementById("pgto-etapa").hidden = true;
  document.getElementById("pgto-confirmacao").hidden = false;
});

document.getElementById("pgto-enviar-whats").addEventListener("click", () => {
  if (pagamentoDemo.aoEnviarWhats) pagamentoDemo.aoEnviarWhats();
});
document.getElementById("pgto-novo").addEventListener("click", () => {
  document.getElementById("pgto-modal").close();
  if (pagamentoDemo.aoNovoPedido) pagamentoDemo.aoNovoPedido();
});
["pgto-fechar", "pgto-fechar-2"].forEach((id) =>
  document.getElementById(id).addEventListener("click", () =>
    document.getElementById("pgto-modal").close()));
document.getElementById("pgto-modal").addEventListener("close", () => {
  const irPagamento = document.getElementById("ir-pagamento");
  if (!carrinhoEl.hidden && !irPagamento.disabled) irPagamento.focus();
});

document.getElementById("ir-pagamento").addEventListener("click", () => {
  if (!validarHorarioRetirada()) return;
  abrirPagamentoDemo(totalPedido(),
    () => enviarEl.click(),
    () => { pedido.clear(); cupomAplicado = ""; document.getElementById("cupom").value = "";
      window.formaPagamentoDemo = ""; atualizarCarrinho(); fecharCarrinho(); });
});

/* ---------- Movimento cinematográfico ----------
   Entrada em camadas, revelação por rolagem, parallax leve,
   contadores do próprio catálogo e microinterações.
   CSS + JS puro, só transform/opacity, respeitando
   quem prefere menos movimento. */
(() => {
  const CONFIG = {
    titulo: ".hero h1",
    heroItens: ".hero-selo, .hero-texto, .hero-acoes, .hero-dados",
    fundoHero: ".hero-foto",
    conteudoHero: ".hero-conteudo",
    proxima: "#cardapio",
    cartoes: ".prato, .destaque",
    grades: ["#grade-pratos"],
    revelarExtra: ".ferramentas",
    grupos: [".grade-destaques", ".grade-horarios", ".faq"],
    parallaxImagens: ".sobre img",
    magneticos: ".botao-principal, .botao-claro, .adicionar, .botao-carrinho",
    numeros: {
      "num-itens": CARDAPIO.length,
      "num-categorias": new Set(CARDAPIO.map((i) => i.categoria)).size,
      "num-pagamento": 3
    },
    escalaHero: 1.22, fatorParallax: 0.16, tetoParallax: 70
  };
  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ponteiroFino = window.matchMedia("(pointer: fine)").matches;
  document.body.classList.add("js-anim");

  const hero = document.querySelector(".hero");
  const titulo = document.querySelector(CONFIG.titulo);
  const fundoHero = CONFIG.fundoHero ? document.querySelector(CONFIG.fundoHero) : null;
  const conteudoHero = CONFIG.conteudoHero ? document.querySelector(CONFIG.conteudoHero) : null;
  const topo = document.querySelector(".topo");

  /* Barra de progresso de leitura */
  const barra = document.createElement("div");
  barra.className = "progresso-leitura";
  barra.setAttribute("aria-hidden", "true");
  document.body.appendChild(barra);

  /* Título revelado palavra por palavra, preservando destaques */
  function dividirTitulo(elemento) {
    let indice = 0;
    const andar = (no) => {
      [...no.childNodes].forEach((filho) => {
        if (filho.nodeType === 3) {
          const fragmento = document.createDocumentFragment();
          filho.textContent.split(/(\s+)/).forEach((parte) => {
            if (!parte) return;
            if (/^\s+$/.test(parte)) {
              fragmento.appendChild(document.createTextNode(" "));
            } else {
              const mascara = document.createElement("span");
              mascara.className = "palavra";
              const dentro = document.createElement("span");
              dentro.className = "palavra-dentro";
              dentro.textContent = parte;
              dentro.style.setProperty("--i", indice++);
              mascara.appendChild(dentro);
              fragmento.appendChild(mascara);
            }
          });
          no.replaceChild(fragmento, filho);
        } else if (filho.nodeType === 1 && filho.tagName !== "BR") {
          andar(filho);
        }
      });
    };
    andar(elemento);
  }

  if (titulo) {
    if (reduzido) {
      titulo.classList.add("titulo-cine", "pronto");
    } else {
      dividirTitulo(titulo);
      titulo.classList.add("titulo-cine");
      requestAnimationFrame(() => requestAnimationFrame(() => titulo.classList.add("pronto")));
    }
  }

  /* Camadas do hero em sequência + indicador de rolagem */
  if (hero) {
    hero.classList.add("entrada-hero");
    if (conteudoHero) conteudoHero.classList.remove("revelar");
    document.querySelectorAll(CONFIG.heroItens).forEach((el, i) => {
      el.classList.add("hero-item");
      el.style.setProperty("--atraso", (320 + i * 140) + "ms");
    });
    if (CONFIG.proxima && !reduzido) {
      const indicador = document.createElement("a");
      indicador.className = "indicador-rolagem";
      indicador.href = CONFIG.proxima;
      indicador.setAttribute("aria-label", "Rolar para ver mais");
      indicador.innerHTML = "<span></span>";
      hero.appendChild(indicador);
    }
  }

  /* Mais alvos de revelação e escalonamento dentro dos grupos */
  if (CONFIG.revelarExtra) {
    document.querySelectorAll(CONFIG.revelarExtra).forEach((el) => el.classList.add("revelar"));
  }
  CONFIG.grupos.forEach((seletor) => {
    document.querySelectorAll(seletor).forEach((grupo) => {
      [...grupo.children].forEach((filho, i) => {
        filho.style.setProperty("--atraso", Math.min(i, 8) * 90 + "ms");
      });
    });
  });
  const observadorRevelar = ("IntersectionObserver" in window && !reduzido)
    ? new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) {
            entrada.target.classList.add("visivel");
            observadorRevelar.unobserve(entrada.target);
          }
        });
      }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" })
    : null;
  document.querySelectorAll(".revelar:not(.visivel)").forEach((el) => {
    if (observadorRevelar) observadorRevelar.observe(el);
    else el.classList.add("visivel");
  });

  /* Cartões: entrada escalonada, inclusive após busca/filtro */
  const observadorCartoes = ("IntersectionObserver" in window && !reduzido)
    ? new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
          if (!entrada.isIntersecting) return;
          const el = entrada.target;
          el.classList.add("visivel");
          observadorCartoes.unobserve(el);
          const atraso = parseInt(el.style.getPropertyValue("--atraso"), 10) || 0;
          setTimeout(() => el.classList.add("assentado"), 900 + atraso);
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" })
    : null;

  function prepararCartao(el, i) {
    if (el.classList.contains("anim-cartao")) return;
    el.classList.remove("revelar");
    el.classList.add("anim-cartao");
    el.style.setProperty("--atraso", Math.min(i, 8) * 55 + "ms");
    el.querySelectorAll("button").forEach((b) => b.classList.add("brilho"));
    if (observadorCartoes) observadorCartoes.observe(el);
    else el.classList.add("visivel", "assentado");
  }
  document.querySelectorAll(CONFIG.cartoes).forEach(prepararCartao);
  CONFIG.grades.forEach((seletor) => {
    const grade = document.querySelector(seletor);
    if (!grade || !("MutationObserver" in window)) return;
    new MutationObserver(() => {
      grade.querySelectorAll(CONFIG.cartoes).forEach(prepararCartao);
    }).observe(grade, { childList: true });
  });

  /* Contadores com números reais do catálogo */
  function animarContador(el, alvo) {
    if (reduzido) { el.textContent = alvo; return; }
    const inicio = performance.now();
    const duracao = 1300;
    const passo = (agora) => {
      const p = Math.min((agora - inicio) / duracao, 1);
      const suave = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(alvo * suave);
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }
  Object.entries(CONFIG.numeros).forEach(([id, alvo]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (reduzido || !("IntersectionObserver" in window)) { el.textContent = alvo; return; }
    const observador = new IntersectionObserver((entradas) => {
      if (entradas[0].isIntersecting) {
        animarContador(el, alvo);
        observador.disconnect();
      }
    }, { threshold: 0.4 });
    observador.observe(el);
  });

  /* Botões com brilho e leve magnetismo no mouse */
  document.querySelectorAll(CONFIG.magneticos).forEach((b) => b.classList.add("brilho"));
  if (ponteiroFino && !reduzido) {
    let atual = null;
    let quadroPendente = false;
    let ultimoEvento = null;
    const mover = () => {
      quadroPendente = false;
      const evento = ultimoEvento;
      if (!evento) return;
      const botao = evento.target.closest(CONFIG.magneticos);
      if (botao !== atual) {
        if (atual) atual.style.transform = "";
        atual = botao;
      }
      if (!botao || botao.disabled) return;
      const caixa = botao.getBoundingClientRect();
      const dx = ((evento.clientX - caixa.left) / caixa.width - 0.5) * 9;
      const dy = ((evento.clientY - caixa.top) / caixa.height - 0.5) * 7;
      botao.style.transform = `translate(${dx.toFixed(1)}px, ${(dy - 2).toFixed(1)}px)`;
    };
    document.addEventListener("pointermove", (evento) => {
      ultimoEvento = evento;
      if (!quadroPendente) { quadroPendente = true; requestAnimationFrame(mover); }
    }, { passive: true });
    document.addEventListener("pointerleave", () => {
      if (atual) { atual.style.transform = ""; atual = null; }
    });
  }

  /* Rolagem: progresso, topo, parallax do hero e das imagens */
  const imagensParallax = CONFIG.parallaxImagens
    ? [...document.querySelectorAll(CONFIG.parallaxImagens)]
    : [];
  let heroVisivel = true;
  if (hero && "IntersectionObserver" in window) {
    new IntersectionObserver((entradas) => { heroVisivel = entradas[0].isIntersecting; })
      .observe(hero);
  }

  function aplicarParallax(agora) {
    const y = window.scrollY;
    if (fundoHero && heroVisivel && y < window.innerHeight * 1.3) {
      const deslocamento = Math.min(y * CONFIG.fatorParallax, CONFIG.tetoParallax);
      const zoom = CONFIG.escalaHero + Math.sin(agora / 9000) * 0.02;
      fundoHero.style.transform =
        `translate3d(0, ${deslocamento.toFixed(1)}px, 0) scale(${zoom.toFixed(3)})`;
    }
    if (conteudoHero && heroVisivel && y < window.innerHeight) {
      conteudoHero.style.transform = `translate3d(0, ${(-y * 0.055).toFixed(1)}px, 0)`;
      conteudoHero.style.opacity = Math.max(0, 1 - y / (window.innerHeight * 0.85)).toFixed(3);
    }
    imagensParallax.forEach((img) => {
      const caixa = img.getBoundingClientRect();
      if (caixa.bottom < 0 || caixa.top > window.innerHeight) return;
      const centro = (caixa.top + caixa.height / 2 - window.innerHeight / 2) / window.innerHeight;
      img.style.transform = `translate3d(0, ${(centro * -22).toFixed(1)}px, 0) scale(1.09)`;
    });
  }

  let rolagemPendente = false;
  function aoRolar() {
    if (rolagemPendente) return;
    rolagemPendente = true;
    requestAnimationFrame((agora) => {
      rolagemPendente = false;
      const y = window.scrollY;
      const maximo = document.documentElement.scrollHeight - window.innerHeight;
      barra.style.transform = `scaleX(${maximo > 0 ? Math.min(y / maximo, 1) : 0})`;
      document.documentElement.classList.toggle("rolou-pagina", y > 90);
      if (topo) topo.classList.toggle("rolou", y > 24);
      if (!reduzido) aplicarParallax(agora);
    });
  }
  window.addEventListener("scroll", aoRolar, { passive: true });
  window.addEventListener("resize", aoRolar, { passive: true });
  aoRolar();

  /* Zoom lento contínuo do fundo do hero, só enquanto ele aparece */
  if (!reduzido && fundoHero) {
    const ciclo = (agora) => {
      if (heroVisivel && !document.hidden) aplicarParallax(agora);
      requestAnimationFrame(ciclo);
    };
    requestAnimationFrame(ciclo);
  }
})();

/* ---------- Internet fraca / offline ----------
   Aviso honesto quando a conexão cai: a página pode estar vindo da
   cópia salva neste aparelho (ver sw.js) e o envio pelo WhatsApp
   continua precisando de internet. */
function atualizarAvisoOffline() {
  const aviso = document.getElementById("aviso-offline");
  if (aviso) aviso.hidden = navigator.onLine;
}
window.addEventListener("online", atualizarAvisoOffline);
window.addEventListener("offline", atualizarAvisoOffline);
atualizarAvisoOffline();

/* Registro do cache do essencial (sw.js), só em http/https: em
   file:// ou navegador sem suporte, a página funciona normalmente,
   sem cache. Qualquer falha aqui é silenciosa de propósito. */
if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* sem cache: segue normal */ });
  });
}
