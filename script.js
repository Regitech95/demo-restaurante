// Sabor & Brasa — cardápio digital demonstrativo
// Troque o número abaixo pelo WhatsApp real do restaurante num projeto de verdade.
const WHATSAPP_DEMONSTRATIVO = "5500000000000";

const CARDAPIO = [
  { id: "picanha", nome: "Picanha na Brasa", categoria: "Pratos principais", preco: 89.9, selo: "Mais pedido",
    descricao: "Fatias suculentas de picanha, farofa da casa, vinagrete e mandioca cozida.", imagem: "imagens/hero-picanha.webp" },
  { id: "burger", nome: "Burger da Brasa", categoria: "Lanches", preco: 42.9, selo: "Artesanal",
    descricao: "Blend de 180g, queijo derretido, maionese defumada e fritas crocantes.", imagem: "imagens/burger.webp" },
  { id: "risoto", nome: "Risoto Cremoso", categoria: "Pratos principais", preco: 54.9, selo: "",
    descricao: "Risoto de parmesão com ervas frescas e toque de limão siciliano.", imagem: "imagens/risoto.webp" },
  { id: "sobremesa", nome: "Chocolate & Morango", categoria: "Sobremesas", preco: 24.9, selo: "Da casa",
    descricao: "Sobremesa de chocolate com morangos frescos e hortelã.", imagem: "imagens/sobremesa.webp" },
  { id: "frango", nome: "Frango Grelhado da Casa", categoria: "Pratos principais", preco: 46.9, selo: "",
    descricao: "Peito de frango marinado, arroz soltinho, legumes na manteiga e salada.", imagem: "imagens/risoto.webp" },
  { id: "salada", nome: "Salada da Horta", categoria: "Entradas", preco: 28.9, selo: "Leve",
    descricao: "Folhas frescas, tomate cereja, queijo coalho grelhado e molho de ervas.", imagem: "imagens/sobremesa.webp" },
  { id: "bolinho", nome: "Bolinho de Costela (6 un.)", categoria: "Entradas", preco: 32.9, selo: "",
    descricao: "Bolinhos crocantes de costela desfiada com geleia de pimenta suave.", imagem: "imagens/burger.webp" },
  { id: "suco", nome: "Suco Natural 500ml", categoria: "Bebidas", preco: 14.9, selo: "",
    descricao: "Laranja, maracujá, abacaxi com hortelã ou limão. Feito na hora.", imagem: "imagens/sobremesa.webp" },
  { id: "refri", nome: "Refrigerante Lata", categoria: "Bebidas", preco: 8.9, selo: "",
    descricao: "Lata 350ml gelada, vários sabores.", imagem: "imagens/burger.webp" },
  { id: "combo", nome: "Combo Família Brasa", categoria: "Combos", preco: 159.9, selo: "Serve 3-4",
    descricao: "Picanha, frango grelhado, arroz, farofa, vinagrete, fritas e 1L de suco.", imagem: "imagens/hero-picanha.webp" },
  { id: "combo-casal", nome: "Combo Casal", categoria: "Combos", preco: 109.9, selo: "",
    descricao: "Dois pratos principais à escolha, entrada para compartilhar e sobremesa.", imagem: "imagens/risoto.webp" },
  { id: "pudim", nome: "Pudim de Leite da Vó", categoria: "Sobremesas", preco: 18.9, selo: "",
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

let categoriaAtiva = "Todos";
const pedido = new Map(); // id -> quantidade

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
const itemPorId = (id) => CARDAPIO.find((item) => item.id === id);

function montarFiltros() {
  const categorias = ["Todos", ...new Set(CARDAPIO.map((item) => item.categoria))];
  filtrosEl.innerHTML = categorias.map((categoria) =>
    `<button class="filtro" data-categoria="${categoria}" aria-pressed="${categoria === categoriaAtiva}">${categoria}</button>`
  ).join("");
  filtrosEl.querySelectorAll(".filtro").forEach((botao) => {
    botao.addEventListener("click", () => {
      categoriaAtiva = botao.dataset.categoria;
      montarFiltros();
      renderizarCardapio();
    });
  });
}

function renderizarCardapio() {
  const termo = normalizar(buscaEl.value.trim());
  const visiveis = CARDAPIO.filter((item) => {
    const naCategoria = categoriaAtiva === "Todos" || item.categoria === categoriaAtiva;
    const naBusca = !termo || normalizar(`${item.nome} ${item.descricao} ${item.categoria}`).includes(termo);
    return naCategoria && naBusca;
  });

  grade.innerHTML = visiveis.map((item) => `
    <article class="prato">
      <img src="${item.imagem}" alt="Foto ilustrativa de ${item.nome}" loading="lazy" decoding="async">
      <div class="prato-corpo">
        <span class="prato-categoria">${item.categoria}</span>
        ${item.selo ? `<span class="selo-prato">${item.selo}</span>` : ""}
        <h3>${item.nome}</h3>
        <p>${item.descricao}</p>
        <div class="prato-rodape">
          <span class="preco">${moeda.format(item.preco)}</span>
          <button class="adicionar" data-adicionar="${item.id}" aria-label="Adicionar ${item.nome} ao pedido">Adicionar +</button>
        </div>
      </div>
    </article>`).join("");

  vazioEl.hidden = visiveis.length > 0;
  resultadoEl.textContent = visiveis.length === CARDAPIO.length
    ? `${visiveis.length} itens no cardápio`
    : `${visiveis.length} ${visiveis.length === 1 ? "item encontrado" : "itens encontrados"}`;

  grade.querySelectorAll("[data-adicionar]").forEach((botao) => {
    botao.addEventListener("click", () => adicionar(botao.dataset.adicionar));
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
          <strong>${item.nome}</strong>
          <small>${moeda.format(item.preco)} cada</small>
          <div class="quantidade">
            <button data-diminuir="${id}" aria-label="Diminuir quantidade de ${item.nome}">−</button>
            <span aria-label="Quantidade">${quantidade}</span>
            <button data-aumentar="${id}" aria-label="Aumentar quantidade de ${item.nome}">+</button>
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

function abrirCarrinho() {
  carrinhoEl.hidden = false;
  fundoEl.hidden = false;
  document.body.style.overflow = "hidden";
  document.getElementById("fechar-carrinho").focus();
}
function fecharCarrinho() {
  carrinhoEl.hidden = true;
  fundoEl.hidden = true;
  document.body.style.overflow = "";
  document.getElementById("abrir-carrinho").focus();
}

document.getElementById("abrir-carrinho").addEventListener("click", abrirCarrinho);
document.getElementById("abrir-carrinho-mobile").addEventListener("click", abrirCarrinho);
document.getElementById("fechar-carrinho").addEventListener("click", fecharCarrinho);
fundoEl.addEventListener("click", fecharCarrinho);
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && !carrinhoEl.hidden) fecharCarrinho();
});
buscaEl.addEventListener("input", renderizarCardapio);

enviarEl.addEventListener("click", () => {
  if (!validarHorarioRetirada()) return;
  const nome = document.getElementById("nome-cliente").value.trim();
  const observacoes = document.getElementById("observacoes").value.trim();
  const linhas = [...pedido.entries()].map(([id, quantidade]) => {
    const item = itemPorId(id);
    return `• ${quantidade}x ${item.nome} — ${moeda.format(item.preco * quantidade)}`;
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
      salvoEm: Date.now()
    }));
  } catch { /* navegador sem armazenamento disponível: segue sem salvar */ }
  atualizarPecaDeNovo();
}
function lerUltimoPedido() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE_ULTIMO_PEDIDO) || "null");
    if (!dados || !Array.isArray(dados.itens)) return null;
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
