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
      <img src="${item.imagem}" alt="Foto ilustrativa de ${item.nome}" loading="lazy">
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

function totalPedido() {
  let total = 0;
  pedido.forEach((quantidade, id) => { total += itemPorId(id).preco * quantidade; });
  return total;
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
  totalEl.textContent = moeda.format(totalPedido());
  enviarEl.disabled = pedido.size === 0;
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
document.getElementById("fechar-carrinho").addEventListener("click", fecharCarrinho);
fundoEl.addEventListener("click", fecharCarrinho);
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && !carrinhoEl.hidden) fecharCarrinho();
});
buscaEl.addEventListener("input", renderizarCardapio);

enviarEl.addEventListener("click", () => {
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
    `Total: ${moeda.format(totalPedido())}`,
    nome ? `Nome: ${nome}` : "",
    observacoes ? `Observações: ${observacoes}` : ""
  ].filter(Boolean).join("\n");

  // Número fictício de demonstração: num projeto real, abre o WhatsApp do restaurante.
  window.open(`https://wa.me/${WHATSAPP_DEMONSTRATIVO}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener");
  mostrarAviso("Pedido montado! (demonstração — nenhum pedido real é enviado)");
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
